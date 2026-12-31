package pl.driveready.packs

import android.app.*
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import java.io.File
import java.io.IOException
import org.json.JSONObject

internal const val RELEASES = "https://github.com/M1CH4L9/drive-ready/releases/download/"
internal fun metered(ctx: Context) = ctx.getSystemService(ConnectivityManager::class.java).isActiveNetworkMetered

// Only a file name crosses the service boundary. The catalogue exceeds Binder's transaction limit.
// One writer, immutable media. A stopped process loses at most the unfinished pack.
class TransferService : Service() {
  companion object {
    private const val CHANNEL = "drive_ready_transfers"
    private const val ID = 52
    @Volatile private var running = false
    @Volatile private var paused = false
    @Volatile private var fraction = 0.0
    @Volatile private var issue = ""
    private fun job(c: Context) = File(c.filesDir, "transfer.json")
    private fun done(c: Context) = File(c.filesDir, "complete.json")

    @Synchronized fun begin(c: Context, json: String, wifi: Boolean) {
      check(!running && !done(c).exists())
      val staged = File(c.filesDir, "transfer.tmp")
      staged.writeText(json)
      check(staged.renameTo(job(c)))
      fraction = 0.0
      issue = ""
      paused = false
      running = true
      try {
        val intent = Intent(c, TransferService::class.java).putExtra("wifi", wifi)
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(intent) else c.startService(intent)
      } catch (e: Exception) {
        running = false
        throw e
      }
    }
    fun pause() { paused = true }
    fun status(c: Context) = mapOf(
      "state" to when {
        running -> "running"
        done(c).exists() -> "done"
        job(c).exists() -> "paused"
        else -> "idle"
      },
      "progress" to fraction, "issue" to issue
    )
    fun completed(c: Context) = done(c).readText()
    @Synchronized fun clear(c: Context) {
      check(!running)
      done(c).delete()
      job(c).delete()
      issue = ""
    }
  }

  private val manager by lazy { getSystemService(NotificationManager::class.java) }
  private var lastReport = 0L
  private var wifiOnly = true
  private var title = "Pobieranie materiałów"

  private fun notification(): Notification {
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL)
      else Notification.Builder(this)
    val open = PendingIntent.getActivity(this, 0,
      packageManager.getLaunchIntentForPackage(packageName), PendingIntent.FLAG_IMMUTABLE)
    return builder.setSmallIcon(android.R.drawable.stat_sys_download)
      .setOngoing(true).setOnlyAlertOnce(true).setContentTitle(title).setContentIntent(open)
      .setProgress(100, (100 * fraction).toInt(), fraction == 0.0).build()
  }

  private fun report(value: Double, force: Boolean = false) {
    if (paused) throw InterruptedException()
    fraction = value.coerceIn(0.0, 1.0)
    val now = SystemClock.elapsedRealtime()
    if (force || now - lastReport >= 800) {
      if (wifiOnly && metered(this)) {
        issue = "Połącz się z Wi-Fi lub zezwól na transfer komórkowy."
        throw InterruptedException()
      }
      lastReport = now
      manager.notify(ID, notification())
    }
  }

  private fun downloadBank(bank: JSONObject) {
    require(bank.getString("tag") == "bank-v1")
    val store = MediaStore(this)
    val packs = bank.getJSONArray("packs")
    val todo = (0 until packs.length()).map { packs.getJSONObject(it) }.filter { p ->
      val files = p.getJSONObject("files")
      files.keys().asSequence().any { File(store.dir, it).length() != files.getLong(it) }
    }
    val total = todo.sumOf { p ->
      val files = p.getJSONObject("files")
      files.keys().asSequence().sumOf { files.getLong(it) }
    }
    var received = 0L
    for (p in todo) {
      val name = p.getString("name")
      require(Regex("B-[0-9]{2}-[0-9a-f]{16}\\.zip").matches(name))
      report(received.toDouble() / total, true)
      val before = received
      for (attempt in 0..2) {
        try {
          store.install(RELEASES + "bank-v1/" + name, p.getJSONObject("files")) {
            received += it
            report(received.toDouble() / total)
          }
          break
        } catch (e: IOException) {
          if (attempt == 2) throw e
          received = before
          Thread.sleep(1000L shl attempt)
          report(received.toDouble() / total, true)
        }
      }
    }
  }

  override fun onBind(intent: Intent?) = null
  override fun onStartCommand(intent: Intent, flags: Int, startId: Int): Int {
    wifiOnly = intent.getBooleanExtra("wifi", true)
    if (Build.VERSION.SDK_INT >= 26) {
      manager.createNotificationChannel(NotificationChannel(CHANNEL, "Pobieranie", NotificationManager.IMPORTANCE_LOW))
    }
    startForeground(ID, notification())
    Thread {
      try {
        val task = JSONObject(job(this).readText())
        report(0.0, true)
        if (task.getString("kind") == "apk") {
          title = "Aktualizacja Drive Ready"
          downloadApk(this, task.getJSONObject("apk")) { report(it) }
        } else {
          downloadBank(task.getJSONObject("bank"))
        }
        check(job(this).renameTo(done(this)))
      } catch (_: InterruptedException) {
        if (issue.isEmpty()) issue = "Pobieranie wstrzymane."
      } catch (_: IOException) {
        issue = "Przerwano pobieranie. Sprawdź połączenie i wolne miejsce."
      } catch (_: Exception) {
        issue = "Nie udało się potwierdzić poprawności plików. Zachowano obecną wersję."
      } finally {
        Handler(Looper.getMainLooper()).post {
          stopForeground(STOP_FOREGROUND_REMOVE)
          stopSelf(startId)
          running = false
        }
      }
    }.start()
    return START_NOT_STICKY
  }

  override fun onTimeout(startId: Int, fgsType: Int) {
    pause()
    stopSelf(startId)
  }
}
