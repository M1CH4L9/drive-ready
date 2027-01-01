package pl.driveready.packs

import android.app.*
import android.content.*
import android.os.Build
import java.util.Calendar

class StudyReminder : BroadcastReceiver() {
  companion object {
    private const val CHANNEL = "study"
    private const val ID = 7312
    private const val FIRE = "pl.driveready.mobile.STUDY"
    private fun prefs(c: Context) = c.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE)
    private fun manager(c: Context) = c.getSystemService(NotificationManager::class.java)

    fun allowed(c: Context): Boolean {
      val m = manager(c)
      return m.areNotificationsEnabled() && (Build.VERSION.SDK_INT < 26 ||
        m.getNotificationChannel(CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE)
    }

    fun configure(c: Context, days: Int, minute: Int, english: Boolean) {
      require(days in 0..127 && minute in 0..1439)
      val m = manager(c)
      if (days != 0 && Build.VERSION.SDK_INT >= 26) {
        m.createNotificationChannel(NotificationChannel(CHANNEL,
          if (english) "Study reminders" else "Przypomnienia o nauce", NotificationManager.IMPORTANCE_DEFAULT))
      }
      prefs(c).edit().putInt("days", days).putInt("minute", minute).putBoolean("en", english).apply()
      if (days == 0) m.cancel(ID)
      schedule(c)
    }

    private fun schedule(c: Context) {
      val p = prefs(c)
      val days = p.getInt("days", 0)
      val alarms = c.getSystemService(AlarmManager::class.java)
      val event = PendingIntent.getBroadcast(c, ID, Intent(c, StudyReminder::class.java).setAction(FIRE),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
      if (days == 0) {
        alarms.cancel(event)
        return
      }
      val now = System.currentTimeMillis()
      val minute = p.getInt("minute", 960)
      for (offset in 0..7) {
        val date = Calendar.getInstance().apply {
          add(Calendar.DATE, offset)
          set(Calendar.HOUR_OF_DAY, minute / 60)
          set(Calendar.MINUTE, minute % 60)
          set(Calendar.SECOND, 0)
          set(Calendar.MILLISECOND, 0)
        }
        val day = (date.get(Calendar.DAY_OF_WEEK) + 5) % 7
        if (date.timeInMillis > now && days and (1 shl day) != 0) {
          alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, date.timeInMillis, event)
          return
        }
      }
    }
  }

  override fun onReceive(c: Context, intent: Intent) {
    val p = prefs(c)
    if (p.getInt("days", 0) == 0) return
    schedule(c)
    if (intent.action != FIRE || !allowed(c)) return
    val day = (Calendar.getInstance().get(Calendar.DAY_OF_WEEK) + 5) % 7
    if (p.getInt("days", 0) and (1 shl day) == 0) return
    val messages = if (p.getBoolean("en", false)) listOf(
      "A quick warm-up" to "Try five questions from a topic you find tricky.",
      "Time for a review" to "Revisit a mistake and see why the right answer works.",
      "Spot the signs" to "Pick a road signs topic and test your memory.",
      "Ready for a challenge?" to "Try a mock exam or practise a few questions."
    ) else listOf(
      "Krótka rozgrzewka" to "Spróbuj rozwiązać pięć pytań z trudnego dla Ciebie tematu.",
      "Czas na powtórkę" to "Wróć do błędu i sprawdź, z czego wynika poprawna odpowiedź.",
      "Pamiętasz te znaki?" to "Wybierz dział ze znakami i sprawdź, ile już pamiętasz.",
      "Masz chwilę na naukę?" to "Podejdź do egzaminu próbnego albo rozwiąż kilka pytań."
    )
    val index = p.getInt("next", 0) % messages.size
    val (title, body) = messages[index]
    val launch = c.packageManager.getLaunchIntentForPackage(c.packageName) ?: return
    val open = PendingIntent.getActivity(c, ID, launch, PendingIntent.FLAG_IMMUTABLE)
    @Suppress("DEPRECATION")
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(c, CHANNEL) else Notification.Builder(c)
    val notice = builder.setSmallIcon(R.drawable.study_car).setContentTitle(title).setContentText(body)
      .setStyle(Notification.BigTextStyle().bigText(body)).setContentIntent(open).setAutoCancel(true).build()
    try {
      manager(c).notify(ID, notice)
      p.edit().putInt("next", (index + 1) % messages.size).apply()
    } catch (_: SecurityException) { /* Permission revoked after the check. */ }
  }
}
