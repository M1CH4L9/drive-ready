package pl.driveready.packs

import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.InputStream
import java.net.URL
import java.security.MessageDigest
import java.util.zip.ZipInputStream
import org.json.JSONObject

class PacksModule : Module() {
  private val ctx get() = requireNotNull(appContext.reactContext)
  private val dir get() = File(ctx.filesDir, "bank").apply { mkdirs() }
  private val allowed = Regex("[0-9a-f]{64}\\.(mp4|jpg)")

  private fun open(src: String): InputStream {
    if (src == "starter") return ctx.assets.open("starter.zip")
    val uri = Uri.parse(src)
    if (uri.scheme == "content") return requireNotNull(ctx.contentResolver.openInputStream(uri))
    require(uri.scheme == "https" && uri.host == "github.com")
    return URL(src).openConnection().apply {
      connectTimeout = 20000
      readTimeout = 45000
    }.getInputStream()
  }

  // Flat packages only. Each filename is the expected SHA-256 of the decoded entry.
  private fun install(src: String, expected: JSONObject) {
    val root = dir
    val tmp = File(root, "import.part")
    val buffer = ByteArray(128 * 1024)
    try {
      ZipInputStream(open(src).buffered()).use { zip ->
        var count = 0
        while (true) {
          val entry = zip.nextEntry ?: break
          val name = entry.name
          require(++count <= expected.length() && allowed.matches(name))
          val size = expected.getLong(name)
          require(size in 1L..128_000_000L)
          val dest = File(root, name)
          val md = MessageDigest.getInstance("SHA-256")
          var total = 0L
          tmp.outputStream().buffered().use { out ->
            while (true) {
              val n = zip.read(buffer)
              if (n < 0) break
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
        check(count == expected.length())
      }
    } finally { tmp.delete() }
  }

  override fun definition() = ModuleDefinition {
    Name("DrivePacks")
    AsyncFunction("install") { src: String, manifest: String -> install(src, JSONObject(manifest)) }
    AsyncFunction("inventory") {
      dir.listFiles()?.filter { allowed.matches(it.name) }?.associate { it.name to it.length().toDouble() } ?: emptyMap<String, Double>()
    }
    AsyncFunction("prune") { list: String ->
      val keep = JSONObject(list)
      dir.listFiles()?.filter { allowed.matches(it.name) && !keep.has(it.name) }?.forEach { it.delete() }
      true
    }
  }
}
