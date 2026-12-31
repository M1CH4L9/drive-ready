package pl.driveready.packs

import android.content.Context
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.InputStream
import java.net.URL
import java.security.MessageDigest
import java.util.zip.ZipInputStream
import org.json.JSONObject

internal class MediaStore(private val ctx: Context) {
  val dir get() = File(ctx.filesDir, "bank").apply { mkdirs() }
  val allowed = Regex("[0-9a-f]{64}\\.(mp4|jpg)")

  private fun open(src: String): InputStream {
    if (src == "starter") return ctx.assets.open("starter.zip")
    val uri = Uri.parse(src)
    require(uri.scheme == "https" && uri.host == "github.com" && src.startsWith(RELEASES + "bank-v1/"))
    return URL(src).openConnection().apply {
      connectTimeout = 20000
      readTimeout = 45000
    }.getInputStream()
  }

  // Flat packages only. Each filename is the expected SHA-256 of the decoded entry.
  fun install(src: String, expected: JSONObject, progress: (Int) -> Unit = {}) {
    val root = dir
    val tmp = File.createTempFile("import", ".part", root)
    val buffer = ByteArray(128 * 1024)
    try {
      ZipInputStream(open(src).buffered()).use { zip ->
        val seen = mutableSetOf<String>()
        while (true) {
          val entry = zip.nextEntry ?: break
          val name = entry.name
          require(allowed.matches(name) && seen.add(name))
          val size = expected.getLong(name)
          require(size in 1L..128_000_000L)
          val dest = File(root, name)
          val md = MessageDigest.getInstance("SHA-256")
          var total = 0L
          tmp.outputStream().buffered().use { out ->
            while (true) {
              val n = zip.read(buffer)
              if (n < 0) break
              progress(n)
              total += n
              require(total <= size)
              md.update(buffer, 0, n)
              out.write(buffer, 0, n)
            }
          }
          val hash = md.digest().joinToString("") { "%02x".format(it) }
          require(total == size && hash == name.substringBefore('.'))
          check(tmp.renameTo(dest))
        }
        check(seen.size == expected.length())
      }
    } finally { tmp.delete() }
  }

}

class PacksModule : Module() {
  private val ctx get() = requireNotNull(appContext.reactContext)
  private val store get() = MediaStore(ctx)
  override fun definition() = ModuleDefinition {
    Name("DrivePacks")
    AsyncFunction("install") { src: String, manifest: String -> store.install(src, JSONObject(manifest)) }
    Function("version") { installed(ctx).versionCode }
    Function("canInstall") { android.os.Build.VERSION.SDK_INT < 26 || ctx.packageManager.canRequestPackageInstalls() }
    Function("metered") { metered(ctx) }
    Function("transfer") { TransferService.status(ctx) }
    Function("pause") { TransferService.pause() }
    AsyncFunction("begin") { json: String, wifi: Boolean ->
      TransferService.begin(ctx, json, wifi)
    }
    AsyncFunction("completed") { TransferService.completed(ctx) }
    AsyncFunction("clearTransfer") { TransferService.clear(ctx) }
    AsyncFunction("openInstaller") { metadata: String ->
      openInstaller(ctx, JSONObject(metadata))
    }
    AsyncFunction("inventory") {
      val media = store
      media.dir.listFiles()?.filter { media.allowed.matches(it.name) }
        ?.associate { it.name to it.length().toDouble() } ?: emptyMap<String, Double>()
    }
    AsyncFunction("prune") { list: String ->
      val keep = JSONObject(list)
      val media = store
      media.dir.listFiles()?.filter { media.allowed.matches(it.name) && !keep.has(it.name) }?.forEach { it.delete() }
      true
    }
  }
}
