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
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import java.util.concurrent.atomic.AtomicReference
import org.json.JSONObject

internal const val RELEASES = "https://github.com/M1CH4L9/drive-ready/releases/download/"
internal fun metered(ctx: Context) = ctx.getSystemService(ConnectivityManager::class.java).isActiveNetworkMetered

// Only a file name crosses the service boundary. The catalogue exceeds Binder's transaction limit.
// Each pack owns disjoint filenames. Only fully verified files become visible.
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

  @Synchronized private fun report(value: Double, force: Boolean = false) {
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
    val root = store.dir
    val todo = (0 until packs.length()).map { packs.getJSONObject(it) }.filter { p ->
      val files = p.getJSONObject("files")
      files.keys().asSequence().any { File(root, it).length() != files.getLong(it) }
    }.map { p ->
      val files = p.getJSONObject("files")
      p to files.keys().asSequence().sumOf { files.getLong(it) }
    }.sortedBy { it.second }
    if (todo.isEmpty()) return
    val total = todo.sumOf { it.second }
    val next = AtomicInteger()
    val failure = AtomicReference<Exception?>()
    val workers = minOf(3, todo.size)
    val pool = Executors.newFixedThreadPool(workers)
    var received = 0L
    fun advance(delta: Long, force: Boolean = false) = synchronized(this) {
      if (failure.get() != null) throw InterruptedException()
      received += delta
      report(received.toDouble() / total, force)
    }
    fun fetch(p: JSONObject) {
      val name = p.getString("name")
      require(Regex("B-[0-9]{2}-[0-9a-f]{16}\\.zip").matches(name))
      for (attempt in 0..2) {
        advance(0, true)
        var partial = 0L
        try {
          store.install(RELEASES + "bank-v1/" + name, p.getJSONObject("files")) {
            partial += it
            advance(it.toLong())
          }
          break
        } catch (e: IOException) {
          if (attempt == 2) throw e
          advance(-partial)
          Thread.sleep(1000L shl attempt)
        }
      }
    }
    repeat(workers) {
      pool.execute {
        try {
          while (failure.get() == null) {
            val pack = todo.getOrNull(next.getAndIncrement()) ?: break
            fetch(pack.first)
          }
        } catch (e: Exception) {
          failure.compareAndSet(null, e)
        }
      }
    }
    pool.shutdown()
    // Keep ownership of the transfer until every writer has closed its temporary file.
    while (!pool.awaitTermination(1, TimeUnit.SECONDS)) {
      if (paused || failure.get() != null) pool.shutdownNow()
    }
    failure.get()?.let { throw it }
    if (paused) throw InterruptedException()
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
