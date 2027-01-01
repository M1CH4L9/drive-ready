package pl.driveready.packs

import android.app.Activity
import android.content.Intent
import expo.modules.kotlin.Promise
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
      ZipInputStream(open(src).buffered(128 * 1024)).use { zip ->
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
          tmp.outputStream().buffered(128 * 1024).use { out ->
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
          val hash = md.digest()
          require(total == size && hash.indices.all { i ->
            (hash[i].toInt() and 255) == name.substring(2*i, 2*i+2).toInt(16)
          })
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
  private var picker: Promise? = null
  private val backupRequest = 5914
  private var cues: android.media.SoundPool? = null
  private var samples = emptyMap<String, Int>()

  override fun definition() = ModuleDefinition {
    AsyncFunction("backupFile") { create: Boolean, promise: Promise ->
      val activity = requireNotNull(appContext.currentActivity)
      check(picker == null)
      val intent = Intent(if (create) Intent.ACTION_CREATE_DOCUMENT else Intent.ACTION_OPEN_DOCUMENT)
        .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
      if (create) intent.putExtra(Intent.EXTRA_TITLE, "Drive-Ready-" + System.currentTimeMillis() + ".json")
      picker = promise
      try {
        activity.startActivityForResult(intent, backupRequest)
      } catch (e: Exception) {
        picker = null
        promise.reject("PICKER", "Cannot open document picker", e)
      }
    }
    OnActivityResult { _, result ->
      if (result.requestCode == backupRequest) {
        val uri = result.data?.data
        picker?.resolve(if (result.resultCode == Activity.RESULT_OK && uri?.scheme == "content") uri.toString() else "")
        picker = null
      }
    }
    AsyncFunction("readBackup") { path: String ->
      val input = requireNotNull(ctx.contentResolver.openInputStream(Uri.parse(path)))
      input.bufferedReader().use { reader ->
        val text = StringBuilder()
        val buf = CharArray(16384)
        while (true) {
          val n = reader.read(buf)
          if (n < 0) break
          require(text.length + n <= 4000000)
          text.append(buf, 0, n)
        }
        text.toString()
      }
    }
    AsyncFunction("writeBackup") { path: String, data: String ->
      require(data.length <= 4000000)
      requireNotNull(ctx.contentResolver.openOutputStream(Uri.parse(path), "wt")).bufferedWriter().use { it.write(data) }
    }
    Name("DrivePacks")
    Function("remindersAllowed") { StudyReminder.allowed(ctx) }
    Function("reminder") { days: Int, minute: Int, english: Boolean ->
      StudyReminder.configure(ctx, days, minute, english)
    }
    AsyncFunction("studyTime") { minute: Int, promise: Promise ->
      val activity = requireNotNull(appContext.currentActivity)
      activity.runOnUiThread {
        if (activity.isFinishing || activity.isDestroyed) promise.resolve(minute)
        else android.app.TimePickerDialog(activity, { _, h, m -> promise.resolve(h * 60 + m) },
          minute / 60, minute % 60, true).apply {
            setOnCancelListener { promise.resolve(minute) }
            show()
          }
      }
    }
    OnCreate {
      val pool = android.media.SoundPool.Builder().setMaxStreams(2)
        .setAudioAttributes(android.media.AudioAttributes.Builder()
          .setUsage(android.media.AudioAttributes.USAGE_MEDIA)
          .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build()
      cues = pool
      samples = mapOf(
        "soft_yes" to R.raw.soft_yes, "soft_no" to R.raw.soft_no,
        "bell_yes" to R.raw.bell_yes, "bell_no" to R.raw.bell_no,
        "pop_yes" to R.raw.pop_yes, "pop_no" to R.raw.pop_no
      ).mapValues { pool.load(ctx, it.value, 1) }
    }
    OnDestroy { cues?.release(); cues = null }
    AsyncFunction("answerTone") { correct: Boolean, style: String ->
      val sample = samples[style + if (correct) "_yes" else "_no"]
      if (sample != null) {
        cues?.play(sample, 1f, 1f, 1, 0, 1f)
      } else {
        val tone = android.media.ToneGenerator(android.media.AudioManager.STREAM_MUSIC, 35)
        tone.startTone(if (correct) android.media.ToneGenerator.TONE_PROP_ACK else android.media.ToneGenerator.TONE_PROP_NACK, 180)
        android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({ tone.release() }, 350)
      }
      Unit
    }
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
    AsyncFunction("cleanup") { keepInstaller: Boolean ->
      if (TransferService.status(ctx)["state"] != "running") {
        store.dir.listFiles()?.filter { it.name.endsWith(".part") }?.forEach { it.delete() }
        File(ctx.filesDir, "updates/download.apk").delete()
        if (!keepInstaller && TransferService.status(ctx)["state"] != "done") {
          File(ctx.filesDir, "updates/Drive-Ready.apk").delete()
        }
      }
      true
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
