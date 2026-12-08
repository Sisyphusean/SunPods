package com.peyi.sonypodsbattery

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.AudioPlaybackConfiguration
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.KeyEvent
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.update

/**
 * Guards against Speak-to-Chat resuming media after the user has manually paused,
 * keeping playback paused when Speak-to-Chat ends and media resumes within the window.
 */
class SpeakToChatPauseGuard(
    private val resumeWindowMs: Long = 3_500L,
    private val cooldownMs: Long = 3_000L
) {

    enum class Action { NONE, PAUSE_MEDIA }

    private fun u(b: Byte) = b.toInt() and 0xff

    private var stcActive = false
    private var wasPlayingBeforeStc = false
    private var stcStartedAtMs = -1L
    private var stcEndedAtMs = -1L
    private var lastPausedAtMs = -1L

    @Synchronized
    fun reset() {
        stcActive = false
        wasPlayingBeforeStc = false
        stcStartedAtMs = -1L
        stcEndedAtMs = -1L
        lastPausedAtMs = -1L
    }

    fun parseSpeakToChatActive(payload: ByteArray): Boolean? {
        if (payload.size >= 4 && u(payload[0]) == 0xf5 && (u(payload[1]) == 0x0c || u(payload[1]) == 0x05)) {
            return u(payload[3]) == 0x01
        }
        if (payload.size >= 3 && u(payload[0]) == 0xf5 && u(payload[1]) == 0x02) {
            return u(payload[if (payload.size >= 4) 3 else 2]) == 0x01
        }
        return null
    }

    fun parsePlaybackPlaying(payload: ByteArray): Boolean? {
        if (payload.size >= 4 && (u(payload[0]) == 0xa5 || u(payload[0]) == 0xa3) && u(payload[1]) == 0x01) {
            // Layout: [a3/a5, 01, enabled, state, ...] where state 1 = play, 2 = pause, 3 = stop.
            val status = u(payload[3])
            return when (status) {
                0x01 -> true
                0x02, 0x03 -> false
                else -> null
            }
        }
        return null
    }

    @Synchronized
    fun onMdrFrame(payload: ByteArray, isMusicActiveNow: Boolean, nowMs: Long): Action {
        val stc = parseSpeakToChatActive(payload)

        if (stc == true) {
            stcActive = true
            wasPlayingBeforeStc = isMusicActiveNow
            stcStartedAtMs = nowMs
            stcEndedAtMs = -1L
            return Action.NONE
        }

        if (stc == false) {
            if (stcActive) {
                stcActive = false
                stcStartedAtMs = -1L
                stcEndedAtMs = nowMs
                if (!wasPlayingBeforeStc && isMusicActiveNow &&
                    (lastPausedAtMs < 0L || nowMs - lastPausedAtMs >= cooldownMs)
                ) {
                    stcEndedAtMs = -1L
                    lastPausedAtMs = nowMs
                    return Action.PAUSE_MEDIA
                }
            }
            return Action.NONE
        }

        if (parsePlaybackPlaying(payload) == true) return onPlaybackStarted(nowMs)

        return Action.NONE
    }

    @Synchronized
    fun onPlaybackStarted(nowMs: Long): Action {
        val inStartWindow = stcActive && stcStartedAtMs >= 0L && (nowMs - stcStartedAtMs) in 0..resumeWindowMs
        val inEndWindow = !stcActive && stcEndedAtMs >= 0L && (nowMs - stcEndedAtMs) in 0..resumeWindowMs
        if (!wasPlayingBeforeStc && (inStartWindow || inEndWindow) &&
            (lastPausedAtMs < 0L || nowMs - lastPausedAtMs >= cooldownMs)
        ) {
            if (inStartWindow) stcStartedAtMs = -1L
            if (inEndWindow) stcEndedAtMs = -1L
            lastPausedAtMs = nowMs
            return Action.PAUSE_MEDIA
        }
        return Action.NONE
    }
}

/**
 * Android wrapper that persists the Speak-to-Chat keep-paused toggle and coordinates
 * media pausing through [RefreshCoordinator] and [AudioManager.AudioPlaybackCallback].
 */
object SpeakToChatGuard {
    private const val PREFS = "automations"
    private const val KEY = "stc_keep_paused_on"

    @Volatile
    private var appContext: Context? = null

    private val guard = SpeakToChatPauseGuard()
    val revision = MutableStateFlow(0)
    private var playbackCallbackRegistered = false
    private val mainHandler = Handler(Looper.getMainLooper())

    private val playbackCallback = object : AudioManager.AudioPlaybackCallback() {
        override fun onPlaybackConfigChanged(configs: MutableList<AudioPlaybackConfiguration>?) {
            val app = appContext ?: return
            if (!enabled(app)) return
            if (configs?.any { it.audioAttributes.usage == AudioAttributes.USAGE_MEDIA } == true) {
                if (guard.onPlaybackStarted(SystemClock.elapsedRealtime()) == SpeakToChatPauseGuard.Action.PAUSE_MEDIA) {
                    pauseMedia(app)
                }
            }
        }
    }

    @Synchronized
    fun init(context: Context) {
        val app = context.applicationContext
        appContext = app
        syncCallback(app)
    }

    fun enabled(context: Context): Boolean =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY, false)

    fun setEnabled(context: Context, on: Boolean) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY, on).apply()
        if (!on) guard.reset()
        syncCallback(context.applicationContext)
        revision.update { it + 1 }
    }

    @Synchronized
    private fun syncCallback(app: Context) {
        val audio = app.getSystemService(AudioManager::class.java) ?: return
        if (enabled(app) && !playbackCallbackRegistered) {
            runCatching {
                audio.registerAudioPlaybackCallback(playbackCallback, mainHandler)
                playbackCallbackRegistered = true
            }
        } else if (!enabled(app) && playbackCallbackRegistered) {
            runCatching {
                audio.unregisterAudioPlaybackCallback(playbackCallback)
            }
            playbackCallbackRegistered = false
        }
    }

    fun onMdrFrame(payload: ByteArray, nowMs: Long = SystemClock.elapsedRealtime()) {
        if (payload.isEmpty()) return
        val b0 = payload[0].toInt() and 0xff
        if (b0 != 0xf5 && b0 != 0xa5 && b0 != 0xa3) return
        val app = appContext ?: return
        if (!enabled(app)) return
        val musicActive = if (b0 == 0xf5) app.getSystemService(AudioManager::class.java)?.isMusicActive == true else false
        val action = guard.onMdrFrame(payload, musicActive, nowMs)
        if (action == SpeakToChatPauseGuard.Action.PAUSE_MEDIA) {
            pauseMedia(app)
        }
    }

    private fun pauseMedia(app: Context) {
        val audio = app.getSystemService(AudioManager::class.java) ?: return
        val t = SystemClock.uptimeMillis()
        audio.dispatchMediaKeyEvent(KeyEvent(t, t, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_MEDIA_PAUSE, 0))
        audio.dispatchMediaKeyEvent(KeyEvent(t, t, KeyEvent.ACTION_UP, KeyEvent.KEYCODE_MEDIA_PAUSE, 0))
        DiagnosticsStore.add(app, "Speak-to-Chat guard: kept paused media paused")
    }
}
