import Foundation
import CryptoKit
import Network
import ZIPFoundation

private enum BankError: Error { case invalid, busy }

private struct Pack: Decodable {
  let name: String
  let files: [String: Int]
  var size: Int { files.values.reduce(0, +) }
}

private struct Transfer: Decodable {
  struct Bank: Decodable {
    let tag: String
    let packs: [Pack]
  }
  let kind: String
  let bank: Bank
}

final class OfflineBank: NSObject, URLSessionDownloadDelegate, @unchecked Sendable {
  private let fm = FileManager.default
  private let monitor = NWPathMonitor()
  private let lock = NSLock()
  private var worker: Task<Void, Never>?
  private var received = 0
  private var total = 0
  private var partial: Int64 = 0
  private var issue = ""
  private let root = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    .appendingPathComponent("bank", isDirectory: true)
  private var job: URL { root.appendingPathComponent("transfer.json") }
  private var done: URL { root.appendingPathComponent("complete.json") }

  override init() {
    super.init()
    monitor.start(queue: DispatchQueue(label: "drive.network"))
  }

  deinit { monitor.cancel() }

  var metered: Bool {
    let path = monitor.currentPath
    return path.isExpensive || path.isConstrained || path.usesInterfaceType(.cellular)
  }

  private func locked<T>(_ action: () throws -> T) rethrows -> T {
    lock.lock()
    defer { lock.unlock() }
    return try action()
  }

  func status() -> [String: Any] {
    locked {
      let state = worker != nil ? "running" : fm.fileExists(atPath: done.path) ? "done" :
        fm.fileExists(atPath: job.path) ? "paused" : "idle"
      let progress = Double(received + Int(partial)) / Double(max(total, 1))
      return ["state": state, "progress": min(1.0, progress), "issue": issue]
    }
  }

  func pause() { locked { worker?.cancel() } }

  func clear() throws {
    try locked {
      guard worker == nil else { throw BankError.busy }
      for file in [job, done] where fm.fileExists(atPath: file.path) { try fm.removeItem(at: file) }
      issue = ""
    }
  }

  func completed() throws -> String { try String(contentsOf: done, encoding: .utf8) }

  func prepare() throws {
    var url = root
    try fm.createDirectory(at: url, withIntermediateDirectories: true)
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    try url.setResourceValues(values)
    try locked {
      if worker != nil { return }
      for item in try fm.contentsOfDirectory(at: root, includingPropertiesForKeys: nil)
        where item.pathExtension == "part" { try fm.removeItem(at: item) }
    }
  }

  private func valid(_ name: String) -> Bool {
    name.range(of: #"^[a-f0-9]{64}\.(jpg|mp4)$"#, options: .regularExpression) != nil
  }

  func inventory() throws -> [String: Int] {
    var files = [String: Int]()
    for item in try fm.contentsOfDirectory(at: root, includingPropertiesForKeys: [.fileSizeKey])
      where valid(item.lastPathComponent) {
      files[item.lastPathComponent] = try item.resourceValues(forKeys: [.fileSizeKey]).fileSize
    }
    return files
  }

  func prune(_ json: String) throws {
    let keep = try JSONDecoder().decode([String: Int].self, from: Data(json.utf8))
    for name in try inventory().keys where keep[name] == nil {
      try fm.removeItem(at: root.appendingPathComponent(name))
    }
  }

  func starter(_ manifest: String) throws {
    guard let url = Bundle.main.url(forResource: "starter", withExtension: "zip") else {
      throw BankError.invalid
    }
    try install(url, try JSONDecoder().decode([String: Int].self, from: Data(manifest.utf8)))
  }

  private func install(_ url: URL, _ expected: [String: Int]) throws {
    let archive = try Archive(url: url, accessMode: .read)
    var seen = Set<String>()
    for entry in archive {
      try Task.checkCancellation()
      let name = entry.path
      guard entry.type == .file, valid(name), seen.insert(name).inserted,
            let size = expected[name], (1...128000000).contains(size),
            entry.uncompressedSize == UInt64(size) else { throw BankError.invalid }
      let dest = root.appendingPathComponent(name)
      let tmp = root.appendingPathComponent(UUID().uuidString + ".part")
      defer { try? fm.removeItem(at: tmp) }
      guard fm.createFile(atPath: tmp.path, contents: nil) else { throw BankError.invalid }
      let output = try FileHandle(forWritingTo: tmp)
      var hash = SHA256()
      var count = 0
      do {
        _ = try archive.extract(entry, bufferSize: 131072) { data in
          try Task.checkCancellation()
          count += data.count
          guard count <= size else { throw BankError.invalid }
          hash.update(data: data)
          try output.write(contentsOf: data)
        }
        try output.close()
      } catch {
        try? output.close()
        throw error
      }
      let digest = hash.finalize().map { String(format: "%02x", $0) }.joined()
      guard count == size, digest == String(name.prefix(64)) else { throw BankError.invalid }
      if fm.fileExists(atPath: dest.path) {
        _ = try fm.replaceItemAt(dest, withItemAt: tmp)
      } else {
        try fm.moveItem(at: tmp, to: dest)
      }
    }
    guard seen.count == expected.count else { throw BankError.invalid }
  }

  func begin(_ json: String, wifi: Bool) throws {
    let data = Data(json.utf8)
    let request = try JSONDecoder().decode(Transfer.self, from: data)
    guard request.kind == "bank", request.bank.tag == "bank-v1" else { throw BankError.invalid }
    try locked {
      guard worker == nil, !fm.fileExists(atPath: done.path) else { throw BankError.busy }
      try data.write(to: job, options: .atomic)
      issue = ""
      received = 0
      total = 0
      partial = 0
      worker = Task.detached(priority: .utility) { [self] in
        do {
          try await download(request.bank.packs, wifi: wifi)
          try Task.checkCancellation()
          try fm.moveItem(at: job, to: done)
        } catch {
          locked {
            issue = Task.isCancelled ? "Pobieranie wstrzymane." :
              "Pobieranie przerwane. Sprawdź połączenie i wolne miejsce, a następnie wznów."
          }
        }
        locked { worker = nil }
      }
    }
  }

  private func download(_ packs: [Pack], wifi: Bool) async throws {
    let files = try inventory()
    let pending = packs.filter { pack in
      pack.files.contains { files[$0.key] != $0.value }
    }.sorted { $0.size < $1.size }
    locked { total = pending.reduce(0) { $0 + $1.size } }
    let config = URLSessionConfiguration.ephemeral
    config.allowsCellularAccess = !wifi
    config.allowsExpensiveNetworkAccess = !wifi
    config.allowsConstrainedNetworkAccess = !wifi
    let session = URLSession(configuration: config, delegate: self, delegateQueue: nil)
    defer { session.invalidateAndCancel() }
    for pack in pending {
      try Task.checkCancellation()
      guard pack.name.range(of: #"^B-[0-9]{2}-[0-9a-f]{16}\.zip$"#, options: .regularExpression) != nil,
            let url = URL(string: "https://github.com/M1CH4L9/drive-ready/releases/download/bank-v1/" + pack.name)
        else { throw BankError.invalid }
      let (tmp, response) = try await session.download(from: url)
      defer { try? fm.removeItem(at: tmp) }
      guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw BankError.invalid }
      try install(tmp, pack.files)
      locked { received += pack.size; partial = 0 }
    }
  }

  func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask,
                  didFinishDownloadingTo location: URL) {}

  func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask,
                  didWriteData bytesWritten: Int64, totalBytesWritten: Int64,
                  totalBytesExpectedToWrite: Int64) {
    locked { partial = totalBytesWritten }
  }
}
