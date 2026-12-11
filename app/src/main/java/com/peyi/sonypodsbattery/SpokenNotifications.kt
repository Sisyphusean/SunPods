package com.peyi.sonypodsbattery

import android.accessibilityservice.AccessibilityServiceInfo
import android.app.Notification
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.view.accessibility.AccessibilityManager
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.update
import java.util.Locale

internal enum class ReadoutMode(val label: String) {
    SENDER_ONLY("App & sender"),
    FULL_MESSAGE("Full message");

    companion object {
        fun fromStored(raw: String?): ReadoutMode =
            entries.firstOrNull { it.name == raw } ?: SENDER_ONLY
    }
}

internal object SpokenNotificationStore {
    private const val PREFS = "spoken_notifications"
    private const val KEY_ENABLED = "on"
    private const val KEY_MODE = "mode"
    private const val KEY_PACKAGES = "allowed_packages"

    val revision = MutableStateFlow(0)

    private fun prefs(context: Context) =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun enabled(context: Context): Boolean =
        prefs(context).getBoolean(KEY_ENABLED, false)

    fun setEnabled(context: Context, on: Boolean) {
        prefs(context).edit().putBoolean(KEY_ENABLED, on).apply()
        if (!on) SpokenNotifications.shutdown()
        revision.update { it + 1 }
    }

    fun mode(context: Context): ReadoutMode =
        ReadoutMode.fromStored(prefs(context).getString(KEY_MODE, null))

    fun setMode(context: Context, mode: ReadoutMode) {
        prefs(context).edit().putString(KEY_MODE, mode.name).apply()
        revision.update { it + 1 }
    }

    fun allowedPackages(context: Context): Set<String> =
        prefs(context).getStringSet(KEY_PACKAGES, emptySet())?.toSet() ?: emptySet()

    fun setPackageAllowed(context: Context, packageName: String, allowed: Boolean) {
        val next = allowedPackages(context).toMutableSet()
        if (allowed) next.add(packageName) else next.remove(packageName)
        prefs(context).edit().putStringSet(KEY_PACKAGES, next).apply()
        revision.update { it + 1 }
    }

    fun isListenerGranted(context: Context): Boolean {
        val flat = Settings.Secure.getString(
            context.contentResolver,
            "enabled_notification_listeners"
        ).orEmpty()
        if (flat.isBlank()) return false
        return flat.split(':').any { token ->
            val cn = ComponentName.unflattenFromString(token.trim())
            cn?.packageName == context.packageName &&
                cn.className == NotificationReaderService::class.java.name
        }
    }
}

internal data class ChatMessageSnapshot(
    val sender: String?,
    val text: String?
)

internal data class NotificationSnapshot(
    val key: String,
    val packageName: String,
    val appName: String,
    val postTime: Long,
    val flags: Int,
    val category: String?,
    val importance: Int,
    val template: String?,
    val title: String?,
    val text: String?,
    val bigText: String?,
    val conversationTitle: String? = null,
    val messagingUser: String? = null,
    val messages: List<ChatMessageSnapshot> = emptyList(),
    val textLines: List<String> = emptyList()
)

internal data class ParsedNotification(
    val appName: String,
    val sender: String?,
    val body: String?,
    val isOwnReply: Boolean = false
)

internal object SpokenNotificationParser {
    private val WHITESPACE = Regex("\\s+")
    private const val TEMPLATE_MESSAGING = "android.app.Notification\$MessagingStyle"
    private const val TEMPLATE_INBOX = "android.app.Notification\$InboxStyle"

    fun parse(snapshot: NotificationSnapshot): ParsedNotification {
        val app = collapse(snapshot.appName).orEmpty()
        return when (snapshot.template) {
            TEMPLATE_MESSAGING -> parseMessaging(snapshot, app)
            TEMPLATE_INBOX -> parseInbox(snapshot, app)
            else -> ParsedNotification(
                appName = app,
                sender = collapse(snapshot.title),
                body = collapse(snapshot.bigText) ?: collapse(snapshot.text)
            )
        }
    }

    private fun parseMessaging(snapshot: NotificationSnapshot, app: String): ParsedNotification {
        val latest = snapshot.messages.lastOrNull {
            !it.text.isNullOrBlank() || !it.sender.isNullOrBlank()
        } ?: snapshot.messages.lastOrNull()
        val msgSender = collapse(latest?.sender)
        val selfUser = collapse(snapshot.messagingUser)
        val isOwnReply = msgSender != null && selfUser != null &&
            msgSender.equals(selfUser, ignoreCase = true)

        val baseSender = msgSender ?: collapse(snapshot.title)
        val convo = collapse(snapshot.conversationTitle)
        val combinedSender = when {
            baseSender != null && convo != null && !convo.equals(baseSender, ignoreCase = true) ->
                "$baseSender in $convo"
            else -> baseSender ?: convo
        }
        val body = collapse(latest?.text)
            ?: collapse(snapshot.bigText)
            ?: collapse(snapshot.text)

        return ParsedNotification(
            appName = app,
            sender = combinedSender,
            body = body,
            isOwnReply = isOwnReply
        )
    }

    private fun parseInbox(snapshot: NotificationSnapshot, app: String): ParsedNotification {
        val latestLine = snapshot.textLines.asReversed().firstNotNullOfOrNull(::collapse)
        return ParsedNotification(
            appName = app,
            sender = collapse(snapshot.title),
            body = latestLine ?: collapse(snapshot.bigText) ?: collapse(snapshot.text)
        )
    }

    fun formatUtterance(
        parsed: ParsedNotification,
        mode: ReadoutMode,
        maxBodyChars: Int = 240
    ): String? {
        val app = collapse(parsed.appName) ?: return null
        val sender = collapse(parsed.sender)?.takeUnless { it.equals(app, ignoreCase = true) }
        if (mode == ReadoutMode.SENDER_ONLY) {
            return if (sender != null) "$app, $sender" else app
        }
        val body = collapse(parsed.body)?.take(maxBodyChars)?.trimEnd()
            ?: return if (sender != null) "$app, $sender" else app
        return if (sender != null) "$app, $sender: $body" else "$app: $body"
    }

    private fun collapse(raw: String?): String? =
        raw?.replace(WHITESPACE, " ")?.trim()?.takeIf { it.isNotEmpty() }
}

internal enum class SkipReason {
    DISABLED,
    MY_NOTIFICATION,
    NOT_TARGET,
    NON_ALERT_NOTIFICATION,
    SILENT,
    PAST_TIMESTAMP,
    SAME_ID,
    ACCESSIBILITY_ENABLED,
    IN_CALL,
    DND_OR_QUIET_HOURS,
    NO_SONY_AUDIO
}

internal data class FilterContext(
    val enabled: Boolean,
    val ownPackage: String,
    val allowedPackages: Set<String>,
    val mode: ReadoutMode,
    val connectedAt: Long,
    val nowMs: Long,
    val accessibilitySpokenActive: Boolean,
    val inCall: Boolean,
    val dndOrQuietHours: Boolean,
    val sonyAudioConnected: Boolean,
    val staleAfterMs: Long = 15_000L,
    val dedupWindowMs: Long = 10_000L
)

internal sealed interface FilterResult {
    data class Allow(val utterance: String) : FilterResult
    data class Skip(val reason: SkipReason) : FilterResult
}

internal class SpokenNotificationFilter {
    companion object {
        private val SKIP_CATEGORIES = setOf(
            Notification.CATEGORY_CALL,
            Notification.CATEGORY_TRANSPORT,
            Notification.CATEGORY_PROGRESS,
            Notification.CATEGORY_SERVICE,
            Notification.CATEGORY_SYSTEM,
            Notification.CATEGORY_ALARM
        )
        private const val BLOCKED_FLAGS =
            Notification.FLAG_ONGOING_EVENT or
                Notification.FLAG_FOREGROUND_SERVICE or
                Notification.FLAG_GROUP_SUMMARY
    }

    private data class DedupEntry(val utterance: String, val atMs: Long)

    private val recentByKey = mutableMapOf<String, DedupEntry>()

    @Synchronized
    fun reset() {
        recentByKey.clear()
    }

    @Synchronized
    fun evaluate(
        snapshot: NotificationSnapshot,
        parsed: ParsedNotification,
        ctx: FilterContext
    ): FilterResult {
        if (!ctx.enabled) return FilterResult.Skip(SkipReason.DISABLED)
        if (snapshot.packageName == ctx.ownPackage || parsed.isOwnReply) {
            return FilterResult.Skip(SkipReason.MY_NOTIFICATION)
        }
        if (snapshot.packageName !in ctx.allowedPackages) {
            return FilterResult.Skip(SkipReason.NOT_TARGET)
        }
        if ((snapshot.flags and BLOCKED_FLAGS) != 0 ||
            (snapshot.category != null && snapshot.category in SKIP_CATEGORIES)
        ) {
            return FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION)
        }
        if (snapshot.importance <= NotificationManager.IMPORTANCE_LOW) {
            return FilterResult.Skip(SkipReason.SILENT)
        }
        if (snapshot.postTime < ctx.connectedAt ||
            (ctx.nowMs - snapshot.postTime) > ctx.staleAfterMs
        ) {
            return FilterResult.Skip(SkipReason.PAST_TIMESTAMP)
        }

        val utterance = SpokenNotificationParser.formatUtterance(parsed, ctx.mode)
            ?: return FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION)

        pruneExpired(ctx.nowMs, ctx.dedupWindowMs)
        val prev = recentByKey[snapshot.key]
        if (prev != null &&
            prev.utterance == utterance &&
            (ctx.nowMs - prev.atMs) <= ctx.dedupWindowMs
        ) {
            return FilterResult.Skip(SkipReason.SAME_ID)
        }

        if (ctx.accessibilitySpokenActive) return FilterResult.Skip(SkipReason.ACCESSIBILITY_ENABLED)
        if (ctx.inCall) return FilterResult.Skip(SkipReason.IN_CALL)
        if (ctx.dndOrQuietHours) return FilterResult.Skip(SkipReason.DND_OR_QUIET_HOURS)
        if (!ctx.sonyAudioConnected) return FilterResult.Skip(SkipReason.NO_SONY_AUDIO)

        recentByKey[snapshot.key] = DedupEntry(utterance, ctx.nowMs)
        return FilterResult.Allow(utterance)
    }

    private fun pruneExpired(nowMs: Long, windowMs: Long) {
        val it = recentByKey.entries.iterator()
        while (it.hasNext()) {
            if (nowMs - it.next().value.atMs > windowMs) it.remove()
        }
    }
}

internal interface SpeechSink {
    fun enqueue(key: String, text: String)
    fun cancel(key: String)
    fun shutdown()
}

internal object SpokenNotificationSpeaker : SpeechSink {
    private const val MAX_QUEUE = 5
    private const val IDLE_SHUTDOWN_MS = 60_000L
    private const val TEST_KEY = "__sunpods_test__"

    private data class Item(val key: String, val text: String, val utteranceId: String)

    private val lock = Any()
    private val main = Handler(Looper.getMainLooper())
    private val queue = ArrayDeque<Item>()
    private var appContext: Context? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var initializing = false
    private var active: Item? = null
    private var focusRequest: AudioFocusRequest? = null
    private var seq = 0L

    private val speechAttributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build()

    private val idleShutdown = Runnable { shutdown() }

    fun initContext(context: Context) {
        synchronized(lock) {
            appContext = context.applicationContext
        }
    }

    fun speakTest(context: Context) {
        initContext(context)
        enqueue(TEST_KEY, "SunPods spoken notifications are ready.")
    }

    override fun enqueue(key: String, text: String) {
        val ctx: Context
        synchronized(lock) {
            ctx = appContext ?: return
            main.removeCallbacks(idleShutdown)
            while (queue.size >= MAX_QUEUE) {
                queue.removeFirst()
            }
            seq++
            queue.addLast(Item(key, text, "sn_$seq"))
            if (active == null) {
                if (ttsReady && tts != null) {
                    startNextLocked()
                } else if (!initializing) {
                    initTtsLocked(ctx)
                }
            }
        }
    }

    override fun cancel(key: String) {
        synchronized(lock) {
            queue.removeAll { it.key == key }
            val current = active
            if (current != null && current.key == key) {
                active = null
                tts?.stop()
                advanceOrIdleLocked()
            }
        }
    }

    override fun shutdown() {
        synchronized(lock) {
            main.removeCallbacks(idleShutdown)
            queue.clear()
            active = null
            abandonFocusLocked()
            val instance = tts
            tts = null
            ttsReady = false
            initializing = false
            runCatching {
                instance?.stop()
                instance?.shutdown()
            }
        }
    }

    private fun initTtsLocked(ctx: Context) {
        initializing = true
        main.post {
            val created = TextToSpeech(ctx) { status ->
                synchronized(lock) {
                    initializing = false
                    if (status == TextToSpeech.SUCCESS) {
                        tts?.let { engine ->
                            engine.setAudioAttributes(speechAttributes)
                            val lang = Locale.getDefault()
                            val res = engine.setLanguage(lang)
                            if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                                engine.setLanguage(Locale.US)
                            }
                            engine.setOnUtteranceProgressListener(progressListener)
                        }
                        ttsReady = true
                        if (active == null) startNextLocked()
                    } else {
                        ttsReady = false
                        queue.clear()
                        active = null
                        tts?.shutdown()
                        tts = null
                    }
                }
            }
            synchronized(lock) {
                tts = created
            }
        }
    }

    private fun startNextLocked() {
        val next = queue.removeFirstOrNull()
        if (next == null) {
            active = null
            abandonFocusLocked()
            main.postDelayed(idleShutdown, IDLE_SHUTDOWN_MS)
            return
        }
        val engine = tts ?: return
        active = next
        requestFocusLocked()
        val result = engine.speak(next.text, TextToSpeech.QUEUE_FLUSH, null, next.utteranceId)
        if (result != TextToSpeech.SUCCESS) {
            active = null
            advanceOrIdleLocked()
        }
    }

    private fun advanceOrIdleLocked() {
        if (queue.isNotEmpty() && ttsReady && tts != null) {
            startNextLocked()
        } else {
            active = null
            abandonFocusLocked()
            main.postDelayed(idleShutdown, IDLE_SHUTDOWN_MS)
        }
    }

    private val progressListener = object : UtteranceProgressListener() {
        override fun onStart(utteranceId: String?) {}

        override fun onDone(utteranceId: String?) {
            onUtteranceFinished(utteranceId)
        }

        @Deprecated("Deprecated in Java")
        override fun onError(utteranceId: String?) {
            onUtteranceFinished(utteranceId)
        }

        override fun onError(utteranceId: String?, errorCode: Int) {
            onUtteranceFinished(utteranceId)
        }

        override fun onStop(utteranceId: String?, interrupted: Boolean) {
            onUtteranceFinished(utteranceId)
        }
    }

    private fun onUtteranceFinished(utteranceId: String?) {
        synchronized(lock) {
            if (active?.utteranceId == utteranceId) {
                active = null
                advanceOrIdleLocked()
            }
        }
    }

    private fun requestFocusLocked() {
        if (focusRequest != null) return
        val audio = appContext?.getSystemService(AudioManager::class.java) ?: return
        val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
            .setAudioAttributes(speechAttributes)
            .setAcceptsDelayedFocusGain(false)
            .setWillPauseWhenDucked(false)
            .setOnAudioFocusChangeListener {}
            .build()
        audio.requestAudioFocus(req)
        focusRequest = req
    }

    private fun abandonFocusLocked() {
        val req = focusRequest ?: return
        focusRequest = null
        appContext?.getSystemService(AudioManager::class.java)?.abandonAudioFocusRequest(req)
    }
}

internal object SpokenNotifications {
    private val filter = SpokenNotificationFilter()

    fun onPosted(
        context: Context,
        snapshot: NotificationSnapshot,
        connectedAt: Long,
        sink: SpeechSink = SpokenNotificationSpeaker
    ): FilterResult {
        val app = context.applicationContext
        val parsed = SpokenNotificationParser.parse(snapshot)
        val ctx = buildFilterContext(app, connectedAt)
        val result = filter.evaluate(snapshot, parsed, ctx)
        if (result is FilterResult.Allow) {
            SpokenNotificationSpeaker.initContext(app)
            sink.enqueue(snapshot.key, result.utterance)
            DiagnosticsStore.add(app, "Spoken notification: ${snapshot.packageName}")
        }
        return result
    }

    fun onRemoved(key: String?, sink: SpeechSink = SpokenNotificationSpeaker) {
        if (key.isNullOrBlank()) return
        sink.cancel(key)
    }

    fun speakTest(context: Context) {
        SpokenNotificationSpeaker.speakTest(context)
    }

    fun shutdown() {
        filter.reset()
        SpokenNotificationSpeaker.shutdown()
    }

    internal fun buildFilterContext(context: Context, connectedAt: Long): FilterContext {
        val am = context.getSystemService(AccessibilityManager::class.java)
        val spokenA11y = am?.isEnabled == true && runCatching {
            am.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_SPOKEN).isNotEmpty()
        }.getOrDefault(false)

        val audio = context.getSystemService(AudioManager::class.java)
        val inCall = CallDetection.isRealCall(audio)

        val nm = context.getSystemService(NotificationManager::class.java)
        val dnd = nm != null && nm.currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL
        val quietHours = QuietHours.enabled(context) && QuietHours.inWindow(context)

        return FilterContext(
            enabled = SpokenNotificationStore.enabled(context),
            ownPackage = context.packageName,
            allowedPackages = SpokenNotificationStore.allowedPackages(context),
            mode = SpokenNotificationStore.mode(context),
            connectedAt = connectedAt,
            nowMs = System.currentTimeMillis(),
            accessibilitySpokenActive = spokenA11y,
            inCall = inCall,
            dndOrQuietHours = dnd || quietHours,
            sonyAudioConnected = hasSonyAudioOutput(context, audio)
        )
    }

    internal fun hasSonyAudioOutput(context: Context, audio: AudioManager?): Boolean {
        if (audio == null) return false
        val saved = SavedDevices.all(context)
        val devices = runCatching { audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS) }.getOrNull() ?: return false
        return devices.any { dev ->
            if (!isBluetoothOutputType(dev.type)) return@any false
            val product = dev.productName?.toString()
            val addr = dev.address
            EarbudModel.fromName(product) != null ||
                saved.any { d ->
                    (!addr.isNullOrBlank() && (
                        d.address.equals(addr, ignoreCase = true) ||
                            EarbudAddresses.load(context, d.id).any { it.equals(addr, ignoreCase = true) }
                        )) || (!product.isNullOrBlank() && d.model.matches(product))
                }
        }
    }

    private fun isBluetoothOutputType(type: Int): Boolean {
        if (type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP) return true
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            (type == AudioDeviceInfo.TYPE_BLE_HEADSET || type == AudioDeviceInfo.TYPE_BLE_SPEAKER)
        ) {
            return true
        }
        return false
    }
}
