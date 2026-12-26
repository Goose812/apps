package app.media.engine

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.media.App
import app.media.MainActivity
import app.media.R
import app.media.data.Item
import kotlinx.coroutines.*

/** A piece of work that outlives its screen: an export, a conversion, a move into the vault. */
class Job(val title: String) {
    var progress by mutableStateOf<Float?>(null)
    var note by mutableStateOf("")
    var state by mutableStateOf(State.RUNNING)
    var error by mutableStateOf<String?>(null)
    var results by mutableStateOf<List<Item>>(emptyList())
    internal var co: kotlinx.coroutines.Job? = null
    fun cancel() { co?.cancel() }
    enum class State { RUNNING, DONE, FAILED, CANCELLED }
}

/** An error whose message is meant to be read by the user as it is. */
class Problem(message: String) : Exception(message)

object Jobs {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    val list = mutableStateListOf<Job>()

    fun run(title: String, work: suspend CoroutineScope.(Job) -> List<Item>): Job {
        val j = Job(title); list.add(0, j)
        j.co = scope.launch {
            JobService.poke()
            try {
                j.results = withContext(Dispatchers.Default) { work(j) }
                j.progress = 1f; j.state = Job.State.DONE
            } catch (e: CancellationException) { j.state = Job.State.CANCELLED }
            catch (e: OutOfMemoryError) { j.error = "This file is too big for the phone's memory at this size. Try a smaller size."; j.state = Job.State.FAILED }
            catch (e: Throwable) { android.util.Log.e("Media", title, e); j.error = explain(e); j.state = Job.State.FAILED }
            JobService.poke()
        }
        return j
    }

    fun explain(e: Throwable): String = when {
        e is Problem -> e.message!!
        e is java.io.FileNotFoundException -> "The file is no longer there, or Android will not let Media open it."
        e.message?.contains("ENOSPC") == true || e.cause?.message?.contains("ENOSPC") == true -> "The phone is out of storage space."
        else -> e.message ?: e.javaClass.simpleName
    }
    val running get() = list.filter { it.state == Job.State.RUNNING }
}

/** Keeps the process alive while a job runs, and shows its progress as a notification. */
class JobService : Service() {
    private val scope = MainScope()
    override fun onBind(i: Intent?) = null
    override fun onDestroy() { scope.cancel(); alive = false }

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        if (i?.action == "cancel") { Jobs.running.forEach { it.cancel() }; return START_NOT_STICKY }
        val type = if (Build.VERSION.SDK_INT >= 35) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROCESSING else ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
        runCatching { startForeground(1, note(), type) }.onFailure { stopSelf(); return START_NOT_STICKY }
        if (!alive) { alive = true
            scope.launch {
                while (Jobs.running.isNotEmpty()) { getSystemService(NotificationManager::class.java).notify(1, note()); delay(700) }
                stopForeground(STOP_FOREGROUND_REMOVE); alive = false; stopSelf()
            }
        }
        return START_NOT_STICKY
    }

    override fun onTimeout(startId: Int, fgsType: Int) { stopSelf() }

    private fun note(): Notification {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("jobs", "Exports", NotificationManager.IMPORTANCE_LOW))
        val r = Jobs.running; val j = r.firstOrNull()
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val stop = PendingIntent.getService(this, 1, Intent(this, JobService::class.java).setAction("cancel"), PendingIntent.FLAG_IMMUTABLE)
        return Notification.Builder(this, "jobs").setSmallIcon(R.drawable.ic_notify).setContentTitle(if (r.size > 1) "${r.size} jobs running" else j?.title ?: "Finishing")
            .setContentText(j?.note).setOngoing(true).setOnlyAlertOnce(true).setContentIntent(open)
            .setProgress(100, ((j?.progress ?: 0f) * 100).toInt(), j?.progress == null)
            .addAction(Notification.Action.Builder(null, "Cancel", stop).build()).build()
    }

    companion object {
        @Volatile private var alive = false
        fun poke() { if (!alive && Jobs.running.isNotEmpty()) runCatching { App.ctx.startForegroundService(Intent(App.ctx, JobService::class.java)) } }
    }
}
