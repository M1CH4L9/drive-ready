package pl.driveready.packs

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import java.io.File
import java.net.URL
import java.security.MessageDigest
import org.json.JSONObject

class UpdateProvider : FileProvider()

// GET_SIGNATURES also works on pre-P devices. Require exactly the original signing identity.
@Suppress("DEPRECATION")
internal fun installed(ctx: Context) =
  ctx.packageManager.getPackageInfo(ctx.packageName, PackageManager.GET_SIGNATURES)

private fun target(ctx: Context) = File(ctx.filesDir, "updates/Drive-Ready.apk")

@Suppress("DEPRECATION")
private fun verify(ctx: Context, file: File, meta: JSONObject) {
  require(file.length() == meta.getLong("size"))
  val hash = MessageDigest.getInstance("SHA-256")
  file.inputStream().use { input ->
    val buf = ByteArray(128 * 1024)
    while (true) {
      val n = input.read(buf)
      if (n < 0) break
      hash.update(buf, 0, n)
    }
  }
  require(hash.digest().joinToString("") { "%02x".format(it) } == meta.getString("sha256"))
  val current = installed(ctx)
  val next = requireNotNull(ctx.packageManager.getPackageArchiveInfo(file.path, PackageManager.GET_SIGNATURES))
  require(next.packageName == ctx.packageName && next.versionCode > current.versionCode)
  require(next.versionCode == meta.getInt("code") && next.versionName == meta.getString("version"))
  val signers = requireNotNull(current.signatures)
  require(signers.isNotEmpty() && signers.contentEquals(next.signatures))
}

internal fun downloadApk(ctx: Context, meta: JSONObject, progress: (Double) -> Unit) {
  val dest = target(ctx)
  dest.parentFile!!.mkdirs()
  val tmp = File(dest.parentFile, "download.apk")
  val version = meta.getString("version")
  val size = meta.getLong("size")
  require(Regex("[0-9]+[.][0-9]+[.][0-9]+").matches(version) && size in 1..512_000_000L)
  try {
    val conn = URL(RELEASES + "v" + version + "/Drive-Ready.apk").openConnection()
    conn.connectTimeout = 20000
    conn.readTimeout = 45000
    conn.getInputStream().use { input ->
      tmp.outputStream().use { out ->
        val buf = ByteArray(128 * 1024)
        var total = 0L
        while (true) {
          val n = input.read(buf)
          if (n < 0) break
          total += n
          require(total <= size)
          progress(total.toDouble() / size)
          out.write(buf, 0, n)
        }
      }
    }
    verify(ctx, tmp, meta)
    check(tmp.renameTo(dest))
  } finally { tmp.delete() }
}

internal fun openInstaller(ctx: Context, meta: JSONObject): Boolean {
  val file = target(ctx)
  verify(ctx, file, meta)
  val permitted = Build.VERSION.SDK_INT < 26 || ctx.packageManager.canRequestPackageInstalls()
  val intent = if (permitted) {
    val uri = FileProvider.getUriForFile(ctx, ctx.packageName + ".updates", file)
    Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
  } else Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.packageName))
  ctx.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  return permitted
}
