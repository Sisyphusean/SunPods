package com.peyi.sonypodsbattery

import android.accessibilityservice.AccessibilityServiceInfo
import android.app.Notification
import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.view.accessibility.AccessibilityManager
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.update
import java.util.Locale

internal fun isDndActive(context: Context): Boolean =
    context.getSystemService(NotificationManager::class.java)?.currentInterruptionFilter
        ?.let {
            it != NotificationManager.INTERRUPTION_FILTER_ALL &&
                it != NotificationManager.INTERRUPTION_FILTER_UNKNOWN
        } ?: false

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

    private val lock = Any()
    @Volatile private var loaded = false
    @Volatile private var cachedEnabled = false
    @Volatile private var cachedMode = ReadoutMode.SENDER_ONLY
    @Volatile private var cachedPackages: Set<String> = emptySet()

    val revision = MutableStateFlow(0)

    private fun ensureLoaded(context: Context) {
        if (loaded) return
        synchronized(lock) {
            if (loaded) return
            val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            cachedEnabled = p.getBoolean(KEY_ENABLED, false)
            cachedMode = ReadoutMode.fromStored(p.getString(KEY_MODE, null))
            cachedPackages = p.getStringSet(KEY_PACKAGES, emptySet())?.toSet() ?: emptySet()
            loaded = true
        }
    }

    fun enabled(context: Context): Boolean {
        ensureLoaded(context)
        return cachedEnabled
    }

    fun setEnabled(context: Context, on: Boolean) {
        ensureLoaded(context)
        synchronized(lock) {
            cachedEnabled = on
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit().putBoolean(KEY_ENABLED, on).apply()
        }
        if (!on) SpokenNotifications.shutdown()
        NotificationBridge.syncConfigAsync(context)
        revision.update { it + 1 }
    }

    fun mode(context: Context): ReadoutMode {
        ensureLoaded(context)
        return cachedMode
    }

    fun setMode(context: Context, mode: ReadoutMode) {
        ensureLoaded(context)
        synchronized(lock) {
            cachedMode = mode
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit().putString(KEY_MODE, mode.name).apply()
        }
        revision.update { it + 1 }
    }

    fun allowedPackages(context: Context): Set<String> {
        ensureLoaded(context)
        return cachedPackages
    }

    fun setPackageAllowed(context: Context, packageName: String, allowed: Boolean) {
        ensureLoaded(context)
        synchronized(lock) {
            val next = if (allowed) cachedPackages + packageName else cachedPackages - packageName
            cachedPackages = next
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit().putStringSet(KEY_PACKAGES, next).apply()
        }
        NotificationBridge.syncConfigAsync(context)
        revision.update { it + 1 }
    }

    fun isListenerGranted(context: Context): Boolean = NotificationBridge.isListenerGranted(context)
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
    val textLines: List<String> = emptyList(),
    val isMediaOrCallStyle: Boolean = false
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
        }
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
        val app = parsed.appName.trim().takeIf { it.isNotEmpty() } ?: return null
        val sender = parsed.sender?.trim()?.takeIf { it.isNotEmpty() && !it.equals(app, ignoreCase = true) }
        val prefix = if (sender != null) "$app, $sender" else app
        if (mode == ReadoutMode.SENDER_ONLY) return prefix
        val body = parsed.body?.trim()?.takeIf { it.isNotEmpty() }?.take(maxBodyChars)?.trimEnd()
            ?: return prefix
        return "$prefix: $body"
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
        val SKIP_CATEGORIES = setOf(
            Notification.CATEGORY_CALL,
            Notification.CATEGORY_TRANSPORT,
            Notification.CATEGORY_PROGRESS,
            Notification.CATEGORY_SERVICE,
            Notification.CATEGORY_SYSTEM,
            Notification.CATEGORY_ALARM
        )
        const val BLOCKED_FLAGS =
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
    fun removeKey(key: String) {
        recentByKey.remove(key)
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
        if (snapshot.isMediaOrCallStyle ||
            (snapshot.flags and BLOCKED_FLAGS) != 0 ||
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

private const val MIN_SPEECH_TIMEOUT_MS = 10_000L
private const val SPEECH_TIMEOUT_PER_CHAR_MS = 150L
private const val MAX_SPEECH_TIMEOUT_MS = 120_000L

/** Bounds how long an utterance can block the queue if the TTS engine never reports completion. */
internal fun speechTimeoutMs(text: String): Long =
    (MIN_SPEECH_TIMEOUT_MS + text.length.coerceAtLeast(0) * SPEECH_TIMEOUT_PER_CHAR_MS)
        .coerceAtMost(MAX_SPEECH_TIMEOUT_MS)

internal object SpokenNotificationSpeaker {
    private const val MAX_QUEUE = 5
    private const val IDLE_SHUTDOWN_MS = 60_000L
    private const val INIT_TIMEOUT_MS = 10_000L
    private const val TEST_KEY = "__sunpods_test__"

    private data class Item(val key: String, val text: String, val utteranceId: String, val isTest: Boolean)

    private val lock = Any()
    private val main = Handler(Looper.getMainLooper())
    private val queue = ArrayDeque<Item>()

    private var appContext: Context? = null
    private var audioManager: AudioManager? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var initializing = false
    private var initGeneration = 0L
    private var pendingInitRunnable: Runnable? = null
    private var active: Item? = null
    private var hasFocus = false
    private var seq = 0L
    private var watchdogUtteranceId: String? = null

    val speechAttributes: AudioAttributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build()

    private val focusRequest: AudioFocusRequest =
        AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
            .setAudioAttributes(speechAttributes)
            .setAcceptsDelayedFocusGain(false)
            .setWillPauseWhenDucked(false)
            .setOnAudioFocusChangeListener {}
            .build()

    private val idleShutdown = Runnable { shutdown() }

    private val utteranceWatchdog = Runnable { onUtteranceTimeout() }

    private val initTimeout = Runnable {
        val toShutdown: TextToSpeech?
        synchronized(lock) {
            if (!initializing) return@Runnable
            initGeneration++
            initializing = false
            pendingInitRunnable = null
            queue.clear()
            active = null
            toShutdown = tts
            tts = null
            ttsReady = false
        }
        runCatching { toShutdown?.shutdown() }
    }

    fun speakTest(context: Context) {
        enqueue(context, TEST_KEY, "SunPods spoken notifications are ready.", isTest = true)
    }

    fun enqueue(context: Context, key: String, text: String, isTest: Boolean = false) {
        val ctx = context.applicationContext
        var speakNow: Pair<TextToSpeech, Item>? = null
        var startInitGen: Long? = null
        synchronized(lock) {
            appContext = ctx
            if (audioManager == null) {
                audioManager = ctx.getSystemService(AudioManager::class.java)
            }
            main.removeCallbacks(idleShutdown)
            while (queue.size >= MAX_QUEUE) {
                queue.removeFirst()
            }
            seq++
            queue.addLast(Item(key, text, "sn_$seq", isTest))
            if (active == null) {
                if (ttsReady && tts != null) {
                    speakNow = popNextForSpeechLocked()
                } else if (!initializing) {
                    initializing = true
                    initGeneration++
                    startInitGen = initGeneration
                }
            }
        }
        if (startInitGen != null) {
            scheduleInit(ctx, startInitGen)
        } else if (speakNow != null) {
            dispatchOrDrain(speakNow.first, speakNow.second)
        }
    }

    fun cancel(key: String) {
        var toStop: TextToSpeech? = null
        synchronized(lock) {
            queue.removeAll { it.key == key }
            val current = active
            if (current != null && current.key == key) {
                active = null
                toStop = tts
            }
        }
        if (toStop != null) {
            runCatching { toStop.stop() }
            drainNext()
        }
    }

    fun shutdown() {
        val toStop: TextToSpeech?
        val toDropFocus: AudioManager?
        val cancelInit: Runnable?
        synchronized(lock) {
            initGeneration++
            cancelInit = pendingInitRunnable
            pendingInitRunnable = null
            initializing = false
            queue.clear()
            active = null
            watchdogUtteranceId = null
            ttsReady = false
            toStop = tts
            tts = null
            toDropFocus = if (hasFocus) {
                hasFocus = false
                audioManager
            } else {
                null
            }
        }
        main.removeCallbacks(idleShutdown)
        main.removeCallbacks(initTimeout)
        main.removeCallbacks(utteranceWatchdog)
        if (cancelInit != null) main.removeCallbacks(cancelInit)
        toDropFocus?.abandonAudioFocusRequest(focusRequest)
        runCatching {
            toStop?.stop()
            toStop?.shutdown()
        }
    }

    private fun scheduleInit(ctx: Context, gen: Long) {
        val runnable = Runnable {
            synchronized(lock) {
                if (gen != initGeneration || appContext == null) return@Runnable
                pendingInitRunnable = null
            }
            var createdRef: TextToSpeech? = null
            var syncStatus: Int? = null
            val created = TextToSpeech(ctx) { status ->
                val inst = createdRef
                if (inst == null) {
                    syncStatus = status
                } else {
                    onTtsInitialized(gen, inst, status)
                }
            }
            createdRef = created
            syncStatus?.let { onTtsInitialized(gen, created, it) }
        }
        synchronized(lock) {
            if (gen != initGeneration) return
            pendingInitRunnable = runnable
        }
        main.post(runnable)
        main.postDelayed(initTimeout, INIT_TIMEOUT_MS)
    }

    private fun onTtsInitialized(gen: Long, created: TextToSpeech, status: Int) {
        main.removeCallbacks(initTimeout)
        val stale: Boolean
        synchronized(lock) {
            stale = gen != initGeneration || appContext == null
            if (!stale) {
                initializing = false
                if (status == TextToSpeech.SUCCESS) {
                    tts = created
                } else {
                    tts = null
                    ttsReady = false
                    queue.clear()
                    active = null
                }
            }
        }
        if (stale) {
            runCatching { created.shutdown() }
            return
        }
        if (status != TextToSpeech.SUCCESS) {
            runCatching { created.shutdown() }
            return
        }
        runCatching {
            created.setAudioAttributes(speechAttributes)
            val lang = Locale.getDefault()
            val res = created.setLanguage(lang)
            if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                created.setLanguage(Locale.US)
            }
            created.setOnUtteranceProgressListener(progressListener)
        }
        synchronized(lock) {
            if (gen != initGeneration || tts !== created) return
            ttsReady = true
        }
        drainNext()
    }

    private fun popNextForSpeechLocked(): Pair<TextToSpeech, Item>? {
        val engine = tts
        if (!ttsReady || engine == null) return null
        val next = queue.removeFirstOrNull() ?: return null
        active = next
        return engine to next
    }

    private fun drainNext() {
        while (true) {
            val pair: Pair<TextToSpeech, Item>?
            val idleAudio: AudioManager?
            synchronized(lock) {
                if (active != null) return
                pair = popNextForSpeechLocked()
                if (pair == null) {
                    idleAudio = if (hasFocus) {
                        hasFocus = false
                        audioManager
                    } else {
                        null
                    }
                } else {
                    idleAudio = null
                }
            }
            if (pair == null) {
                idleAudio?.abandonAudioFocusRequest(focusRequest)
                main.postDelayed(idleShutdown, IDLE_SHUTDOWN_MS)
                return
            }
            if (dispatchSpeech(pair.first, pair.second)) return
        }
    }

    private fun dispatchOrDrain(engine: TextToSpeech, item: Item) {
        if (!dispatchSpeech(engine, item)) {
            drainNext()
        }
    }

    private fun dispatchSpeech(engine: TextToSpeech, item: Item): Boolean {
        val ctx: Context?
        val audio: AudioManager?
        synchronized(lock) {
            ctx = appContext
            audio = audioManager
        }
        if (!item.isTest && ctx != null && !canStillSpeak(ctx, audio)) {
            val dropFocus: AudioManager?
            synchronized(lock) {
                if (active?.utteranceId == item.utteranceId) active = null
                queue.clear()
                dropFocus = if (hasFocus) {
                    hasFocus = false
                    audioManager
                } else {
                    null
                }
            }
            dropFocus?.abandonAudioFocusRequest(focusRequest)
            main.postDelayed(idleShutdown, IDLE_SHUTDOWN_MS)
            return true
        }

        var needFocus = false
        synchronized(lock) {
            if (!hasFocus && audio != null) {
                hasFocus = true
                needFocus = true
            }
        }
        if (needFocus) {
            audio?.requestAudioFocus(focusRequest)
        }

        val result = runCatching {
            engine.speak(item.text, TextToSpeech.QUEUE_FLUSH, null, item.utteranceId)
        }.getOrDefault(TextToSpeech.ERROR)
        if (result == TextToSpeech.SUCCESS) {
            scheduleUtteranceWatchdog(item)
            return true
        }

        synchronized(lock) {
            if (active?.utteranceId == item.utteranceId) active = null
        }
        return false
    }

    private fun scheduleUtteranceWatchdog(item: Item) {
        synchronized(lock) {
            watchdogUtteranceId = item.utteranceId
        }
        main.removeCallbacks(utteranceWatchdog)
        main.postDelayed(utteranceWatchdog, speechTimeoutMs(item.text))
    }

    /** Recovers from a TTS engine that accepted an utterance but never reported done/error/stop. */
    private fun onUtteranceTimeout() {
        val toStop: TextToSpeech?
        val ctx: Context?
        synchronized(lock) {
            val current = active ?: return
            if (watchdogUtteranceId != current.utteranceId) return
            active = null
            watchdogUtteranceId = null
            toStop = tts
            ctx = appContext
        }
        runCatching { toStop?.stop() }
        if (ctx != null) DiagnosticsStore.add(ctx, "Spoken notification: TTS timed out")
        drainNext()
    }

    private fun canStillSpeak(context: Context, audio: AudioManager?): Boolean =
        SpokenNotificationStore.enabled(context) &&
            !CallDetection.isRealCall(audio) &&
            !isDndActive(context) &&
            !(QuietHours.enabled(context) && QuietHours.inWindow(context)) &&
            SpokenNotifications.hasSonyAudioOutput(context, audio, speechAttributes)

    private val progressListener = object : UtteranceProgressListener() {
        override fun onStart(utteranceId: String?) {}
        override fun onDone(utteranceId: String?) = onUtteranceFinished(utteranceId)
        @Deprecated("Deprecated in Java")
        override fun onError(utteranceId: String?) = onUtteranceFinished(utteranceId)
        override fun onError(utteranceId: String?, errorCode: Int) = onUtteranceFinished(utteranceId)
        override fun onStop(utteranceId: String?, interrupted: Boolean) = onUtteranceFinished(utteranceId)
    }

    private fun onUtteranceFinished(utteranceId: String?) {
        val mine: Boolean
        synchronized(lock) {
            mine = active?.utteranceId == utteranceId
            if (mine) {
                active = null
                if (watchdogUtteranceId == utteranceId) watchdogUtteranceId = null
            }
        }
        if (mine) drainNext()
    }
}

internal object SpokenNotifications {
    private val filter = SpokenNotificationFilter()

    fun onPosted(
        context: Context,
        snapshot: NotificationSnapshot,
        connectedAt: Long,
        onAllow: (Context, String, String) -> Unit = { ctx, key, text ->
            SpokenNotificationSpeaker.enqueue(ctx, key, text)
        }
    ): FilterResult {
        val app = context.applicationContext
        val parsed = SpokenNotificationParser.parse(snapshot)
        val ctx = buildFilterContext(app, connectedAt)
        val result = filter.evaluate(snapshot, parsed, ctx)
        if (result is FilterResult.Allow) {
            onAllow(app, snapshot.key, result.utterance)
            DiagnosticsStore.add(app, "Spoken notification: played")
        }
        return result
    }

    fun onRemoved(
        key: String?,
        onCancel: (String) -> Unit = SpokenNotificationSpeaker::cancel
    ) {
        if (key.isNullOrBlank()) return
        filter.removeKey(key)
        onCancel(key)
    }

    fun speakTest(context: Context) {
        SpokenNotificationSpeaker.speakTest(context)
    }

    fun stopSpeaking() {
        SpokenNotificationSpeaker.shutdown()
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
            dndOrQuietHours = isDndActive(context) || quietHours,
            sonyAudioConnected = hasSonyAudioOutput(context, audio, SpokenNotificationSpeaker.speechAttributes)
        )
    }

    internal fun hasSonyAudioOutput(
        context: Context,
        audio: AudioManager?,
        attributes: AudioAttributes = SpokenNotificationSpeaker.speechAttributes
    ): Boolean {
        if (audio == null) return false
        val routed = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            runCatching { audio.getAudioDevicesForAttributes(attributes) }.getOrNull().orEmpty()
        } else {
            emptyList()
        }
        val devices = if (routed.isNotEmpty()) {
            routed
        } else {
            runCatching { audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS).toList() }.getOrDefault(emptyList())
        }
        if (devices.isEmpty()) return false
        val saved = SavedDevices.all(context)
        val addressesById = saved.associate { it.id to EarbudAddresses.load(context, it.id) }
        return devices.any { dev ->
            isSonyAudioDevice(
                type = dev.type,
                productName = dev.productName?.toString(),
                address = dev.address,
                saved = saved,
                addressesById = addressesById
            )
        }
    }

    internal fun isSonyAudioDevice(
        type: Int,
        productName: String?,
        address: String?,
        saved: List<SavedDevice>,
        addressesById: Map<String, List<String>>
    ): Boolean {
        if (!isBluetoothOutputType(type)) return false
        if (EarbudModel.fromName(productName) != null) return true
        return !address.isNullOrBlank() &&
            SavedDevices.findMatch(saved, address = address) { addressesById[it.id].orEmpty() } != null
    }

    private fun isBluetoothOutputType(type: Int): Boolean =
        type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP ||
            (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                (type == AudioDeviceInfo.TYPE_BLE_HEADSET || type == AudioDeviceInfo.TYPE_BLE_SPEAKER))
}
