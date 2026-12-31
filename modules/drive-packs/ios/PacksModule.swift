import ExpoModulesCore
import UIKit
import UniformTypeIdentifiers

public final class PacksModule: Module {
  private let bank = OfflineBank()
  private let picker = BackupPicker()

  public func definition() -> ModuleDefinition {
    Name("DrivePacks")
    Function("version") { Int(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "1") ?? 1 }
    Function("metered") { self.bank.metered }
    Function("transfer") { self.bank.status() }
    Function("pause") { self.bank.pause() }
    AsyncFunction("cleanup") { (_: Bool) in try self.bank.prepare() }
    AsyncFunction("inventory") { try self.bank.inventory() }
    AsyncFunction("install") { (source: String, manifest: String) in
      guard source == "starter" else { throw CocoaError(.fileReadUnsupportedScheme) }
      try self.bank.starter(manifest)
    }
    AsyncFunction("begin") { (json: String, wifi: Bool) in try self.bank.begin(json, wifi: wifi) }
    AsyncFunction("completed") { try self.bank.completed() }
    AsyncFunction("clearTransfer") { try self.bank.clear() }
    AsyncFunction("prune") { (keep: String) in try self.bank.prune(keep) }
    AsyncFunction("exportBackup") { (payload: String, promise: Promise) in
      self.picker.open(self.appContext?.utilities?.currentViewController(), payload, promise)
    }.runOnQueue(.main)
    AsyncFunction("importBackup") { (promise: Promise) in
      self.picker.open(self.appContext?.utilities?.currentViewController(), nil, promise)
    }.runOnQueue(.main)
  }
}

private final class BackupPicker: NSObject, UIDocumentPickerDelegate {
  private var result: Promise?
  private var export: URL?

  func open(_ host: UIViewController?, _ payload: String?, _ promise: Promise) {
    guard let host, result == nil else {
      promise.reject("PICKER", "Nie można otworzyć aplikacji Pliki.")
      return
    }
    let controller: UIDocumentPickerViewController
    if let payload {
      let tmp = FileManager.default.temporaryDirectory.appendingPathComponent("Drive-Ready-\(Int(Date().timeIntervalSince1970)).json")
      do {
        try payload.write(to: tmp, atomically: true, encoding: .utf8)
      } catch {
        promise.reject(error)
        return
      }
      export = tmp
      controller = UIDocumentPickerViewController(forExporting: [tmp], asCopy: true)
    } else {
      controller = UIDocumentPickerViewController(forOpeningContentTypes: [.json], asCopy: true)
    }
    result = promise
    controller.delegate = self
    host.present(controller, animated: true)
  }

  private func finish() {
    if let export { try? FileManager.default.removeItem(at: export) }
    export = nil
    result = nil
  }

  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
    result?.resolve(nil)
    finish()
  }

  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    defer { finish() }
    guard let url = urls.first else { result?.resolve(nil); return }
    if export != nil { result?.resolve(true); return }
    do {
      guard let size = try url.resourceValues(forKeys: [.fileSizeKey]).fileSize, size <= 16000000
        else { throw CocoaError(.fileReadTooLarge) }
      result?.resolve(try String(contentsOf: url, encoding: .utf8))
    } catch { result?.reject(error) }
  }
}
