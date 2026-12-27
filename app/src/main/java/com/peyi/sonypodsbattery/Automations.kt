package com.peyi.sonypodsbattery

import android.Manifest
import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.net.wifi.WifiInfo
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import org.json.JSONArray
import org.json.JSONObject

/*
 * Automations: SunPods switches noise control for you, the way Sony's Adaptive Sound Control does,
 * but driven by things the phone already knows: a call, walking, Focus/Do Not Disturb, or the
 * Wi-Fi you're on. Everything runs on the phone while the earbuds are connected. When the
 * trigger ends, the mode you had before comes back, unless you changed it yourself meanwhile.
 */

enum class AutoAction(val label: String, val short: String) {
    NC("Noise Cancelling", "Cancelling"),
    AMBIENT("Ambient Sound", "Ambient"),
    AMBIENT_VOICE("Ambient Sound with Focus on Voice", "Ambient + Voice"),
    OFF("Off", "Off");

    val mode: ListeningMode
        get() = when (this) {
            NC -> ListeningMode.NOISE_CANCELLING
            AMBIENT, AMBIENT_VOICE -> ListeningMode.AMBIENT
            OFF -> ListeningMode.OFF
        }

    companion object {
        fun from(name: String?, fallback: AutoAction) = entries.firstOrNull { it.name == name } ?: fallback
    }
}

enum class Trigger(val label: String) { CALL("Call"), RUNNING("Running"), WALKING("Walking"), FOCUS("Focus"), PLACE("Place") }

data class Rule(val enabled: Boolean, val action: AutoAction)
data class Place(val ssid: String, val action: AutoAction)

object AutomationStore {
    private const val PREFS = "automations"
    private fun p(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    private val defaults = mapOf(
        Trigger.CALL to AutoAction.AMBIENT_VOICE,
        Trigger.RUNNING to AutoAction.AMBIENT,
        Trigger.WALKING to AutoAction.AMBIENT,
        Trigger.FOCUS to AutoAction.NC
    )

    fun rule(context: Context, trigger: Trigger): Rule = Rule(
        p(context).getBoolean("${trigger.name}_on", false),
        AutoAction.from(p(context).getString("${trigger.name}_action", null), defaults[trigger] ?: AutoAction.NC)
    )

    fun setRule(context: Context, trigger: Trigger, rule: Rule) {
        p(context).edit().putBoolean("${trigger.name}_on", rule.enabled).putString("${trigger.name}_action", rule.action.name).commit()
        AutomationEngine.current?.let { it.listen(); it.evaluate() }
    }

    fun places(context: Context): List<Place> = runCatching {
        val a = JSONArray(p(context).getString("places", "[]"))
        (0 until a.length()).map { a.getJSONObject(it) }.map { Place(it.getString("ssid"), AutoAction.from(it.optString("action"), AutoAction.NC)) }
    }.getOrDefault(emptyList())

    fun setPlaces(context: Context, places: List<Place>) {
        val a = JSONArray()
        places.forEach { a.put(JSONObject().put("ssid", it.ssid).put("action", it.action.name)) }
        p(context).edit().putString("places", a.toString()).commit()
        AutomationEngine.current?.let { it.listen(); it.evaluate() }
    }

    /** Which automation is in charge right now, for the Home screen. */
    fun active(context: Context): String? = p(context).getString("active_label", null)
    internal fun setActive(context: Context, label: String?) = p(context).edit().putString("active_label", label).apply()

    internal fun before(context: Context): Pair<ListeningMode, Boolean>? {
        val m = p(context).getString("before_mode", null) ?: return null
        return ListeningMode.fromStored(m)?.let { it to p(context).getBoolean("before_voice", false) }
    }
    internal fun setBefore(context: Context, mode: ListeningMode?, voice: Boolean) =
        p(context).edit().putString("before_mode", mode?.name).putBoolean("before_voice", voice).apply()
    internal fun applied(context: Context): String? = p(context).getString("applied", null)
    internal fun setApplied(context: Context, value: String?) = p(context).edit().putString("applied", value).apply()

    fun anyOn(context: Context) = Trigger.entries.any { it != Trigger.PLACE && rule(context, it).enabled } || places(context).isNotEmpty()
}

/** Current Wi-Fi name, or null when not on Wi-Fi or location isn't allowed. */
@Suppress("DEPRECATION")
internal fun currentSsid(context: Context): String? {
    if (context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) return null
    val raw = runCatching { context.getSystemService(WifiManager::class.java)?.connectionInfo?.ssid }.getOrNull()
    return cleanSsid(raw)
}

private fun cleanSsid(raw: String?): String? =
    raw?.removePrefix("\"")?.removeSuffix("\"")?.takeIf { it.isNotBlank() && it != WifiManager.UNKNOWN_SSID && it != "<unknown ssid>" }

class AutomationEngine private constructor(private val context: Context) {
    private val main = Handler(Looper.getMainLooper())
    private var inCall = false
    private var walking = false
    private var running = false
    private var focus = false
    private var ssid: String? = null
    private var lastStep = 0L
    private val recentSteps = ArrayDeque<Long>()

    private val audio = context.getSystemService(AudioManager::class.java)
    private val confirmVoipCall = Runnable {
        if (CallDetection.isRealCall(audio)) {
            inCall = true
            evaluate()
        }
    }

    private fun updateCallState(mode: Int) {
        main.removeCallbacks(confirmVoipCall)
        when (mode) {
            AudioManager.MODE_IN_CALL -> {
                inCall = true
                evaluate()
            }
            AudioManager.MODE_IN_COMMUNICATION -> {
                if (CallDetection.isRealCall(audio)) {
                    main.postDelayed(confirmVoipCall, 2_500L)
                } else {
                    inCall = false
                    evaluate()
                }
            }
            else -> {
                inCall = false
                evaluate()
            }
        }
    }

    private val modeListener = AudioManager.OnModeChangedListener { mode ->
        updateCallState(mode)
    }

    private val sensors = context.getSystemService(SensorManager::class.java)
    private val stepListener = object : SensorEventListener {
        override fun onSensorChanged(event: SensorEvent) {
            val now = System.currentTimeMillis()
            lastStep = now
            recentSteps.addLast(now)
            while (recentSteps.isNotEmpty() && now - recentSteps.first() > 30_000) recentSteps.removeFirst()
            // Walking: a steady 10 or more steps within 30 seconds. Running: a cadence of about
            // 140 steps a minute or more, which walking rarely reaches.
            val nowRunning = recentSteps.size >= RUNNING_STEPS_IN_30S
            if (!walking && recentSteps.size >= 10 || nowRunning != running) {
                walking = true
                running = nowRunning
                evaluate()
            }
            main.removeCallbacks(stopWalking)
            main.postDelayed(stopWalking, 60_000)
        }
        override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
    }
    private val stopWalking = Runnable {
        if (walking && System.currentTimeMillis() - lastStep >= 59_000) {
            walking = false
            running = false
            recentSteps.clear()
            evaluate()
        }
    }

    private val focusReceiver = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            focus = readFocus()
            evaluate()
        }
    }

    private val connectivity = context.getSystemService(ConnectivityManager::class.java)
    private val wifiCallback = object : ConnectivityManager.NetworkCallback(
        if (Build.VERSION.SDK_INT >= 31) FLAG_INCLUDE_LOCATION_INFO else 0
    ) {
        override fun onCapabilitiesChanged(network: Network, caps: NetworkCapabilities) {
            val info = if (Build.VERSION.SDK_INT >= 31) caps.transportInfo as? WifiInfo else null
            val name = cleanSsid(info?.ssid) ?: currentSsid(context)
            if (name != ssid) { ssid = name; main.post { evaluate() } }
        }
        override fun onLost(network: Network) { ssid = null; main.post { evaluate() } }
    }

    private fun readFocus(): Boolean = isDndActive(context)

    private var listeningCall = false
    private var listeningSteps = false
    private var listeningFocus = false
    private var listeningWifi = false

    private fun start() {
        listen()
        evaluate()
    }

    /** Matches what's registered to the rules that are on. Called again whenever a rule changes. */
    fun listen() {
        val wantCall = AutomationStore.rule(context, Trigger.CALL).enabled && Build.VERSION.SDK_INT >= 31
        val wantSteps = (AutomationStore.rule(context, Trigger.WALKING).enabled || AutomationStore.rule(context, Trigger.RUNNING).enabled) &&
            context.checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED
        val wantFocus = AutomationStore.rule(context, Trigger.FOCUS).enabled
        val wantWifi = AutomationStore.places(context).isNotEmpty()

        if (wantCall != listeningCall) {
            if (wantCall) runCatching { audio?.addOnModeChangedListener(context.mainExecutor, modeListener) }
            else {
                main.removeCallbacks(confirmVoipCall)
                runCatching { audio?.removeOnModeChangedListener(modeListener) }
            }
            listeningCall = wantCall
        }
        if (!wantCall) main.removeCallbacks(confirmVoipCall)
        inCall = wantCall && CallDetection.isRealCall(audio)

        if (wantSteps != listeningSteps) {
            if (wantSteps) {
                sensors?.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR)?.let {
                    // Batched: the phone's sensor hub collects steps and hands them over every 10 s or so.
                    sensors.registerListener(stepListener, it, SensorManager.SENSOR_DELAY_NORMAL, 10_000_000)
                }
            } else {
                runCatching { sensors?.unregisterListener(stepListener) }
                walking = false
                running = false
                recentSteps.clear()
            }
            listeningSteps = wantSteps
        }

        if (wantFocus != listeningFocus) {
            if (wantFocus) context.registerReceiver(focusReceiver, IntentFilter(NotificationManager.ACTION_INTERRUPTION_FILTER_CHANGED))
            else runCatching { context.unregisterReceiver(focusReceiver) }
            listeningFocus = wantFocus
        }
        focus = wantFocus && readFocus()

        if (wantWifi != listeningWifi) {
            if (wantWifi) runCatching {
                connectivity?.registerNetworkCallback(NetworkRequest.Builder().addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build(), wifiCallback)
            } else runCatching { connectivity?.unregisterNetworkCallback(wifiCallback) }
            listeningWifi = wantWifi
        }
        ssid = if (wantWifi) currentSsid(context) else null
    }

    private fun stop() {
        if (listeningCall) runCatching { audio?.removeOnModeChangedListener(modeListener) }
        if (listeningSteps) runCatching { sensors?.unregisterListener(stepListener) }
        if (listeningFocus) runCatching { context.unregisterReceiver(focusReceiver) }
        if (listeningWifi) runCatching { connectivity?.unregisterNetworkCallback(wifiCallback) }
        listeningCall = false; listeningSteps = false; listeningFocus = false; listeningWifi = false
        main.removeCallbacksAndMessages(null)
        AutomationStore.setActive(context, null)
    }

    /** Picks the strongest active trigger: a call beats running beats walking beats Focus beats a place. */
    fun evaluate() {
        val model = EarbudModel.current(context)
        if (!model.hasNoiseControl) {
            AutomationStore.setActive(context, null)
            return
        }
        val rules = Trigger.entries.filter { it != Trigger.PLACE }.associateWith { AutomationStore.rule(context, it) }
        val place = ssid?.let { s -> AutomationStore.places(context).firstOrNull { it.ssid == s } }
        val winner: Pair<String, AutoAction>? = when {
            inCall && rules.getValue(Trigger.CALL).enabled -> "During a call" to rules.getValue(Trigger.CALL).action
            running && rules.getValue(Trigger.RUNNING).enabled -> "Running" to rules.getValue(Trigger.RUNNING).action
            walking && rules.getValue(Trigger.WALKING).enabled -> "Walking" to rules.getValue(Trigger.WALKING).action
            focus && rules.getValue(Trigger.FOCUS).enabled -> "Focus or Do Not Disturb" to rules.getValue(Trigger.FOCUS).action
            place != null -> "At ${place.ssid}" to place.action
            else -> null
        }
        val key = winner?.let { "${it.first}|${it.second.name}" }
        if (key == AutomationStore.applied(context)) return
        val now = BatteryStore.load(context)

        if (winner == null) {
            // Trigger ended: restore the earlier mode if the earbuds are still where we put them.
            val before = AutomationStore.before(context)
            val applied = AutomationStore.applied(context)?.substringAfter('|')?.let { AutoAction.from(it, AutoAction.NC) }
            val appliedMode = applied?.mode?.let { if (!model.hasAnc && it == ListeningMode.NOISE_CANCELLING) ListeningMode.AMBIENT else it }
            if (before != null && appliedMode != null && now.listeningMode == appliedMode) {
                val restoreMode = if (!model.hasAnc && before.first == ListeningMode.NOISE_CANCELLING) ListeningMode.AMBIENT else before.first
                RefreshCoordinator.enqueueSetListeningMode(context, restoreMode, now.ambientLevel, before.second, System.currentTimeMillis())
                DiagnosticsStore.add(context, "Automation ended; back to ${restoreMode.name}")
            }
            AutomationStore.setBefore(context, null, false)
            AutomationStore.setApplied(context, null)
            AutomationStore.setActive(context, null)
            return
        }

        if (AutomationStore.applied(context) == null) AutomationStore.setBefore(context, now.listeningMode, now.focusOnVoice)
        val (label, action) = winner
        val targetMode = if (!model.hasAnc && action.mode == ListeningMode.NOISE_CANCELLING) ListeningMode.AMBIENT else action.mode
        RefreshCoordinator.enqueueSetListeningMode(
            context, targetMode, now.ambientLevel,
            if (action == AutoAction.AMBIENT_VOICE) true else if (action == AutoAction.AMBIENT) false else now.focusOnVoice,
            System.currentTimeMillis()
        )
        AutomationStore.setApplied(context, key)
        AutomationStore.setActive(context, label)
        DiagnosticsStore.add(context, "Automation: $label -> ${action.name}")
    }

    companion object {
        /** About 140 steps a minute, sustained over 30 seconds. */
        const val RUNNING_STEPS_IN_30S = 70

        @Volatile var current: AutomationEngine? = null
            private set

        fun start(context: Context) {
            if (current != null) return
            current = AutomationEngine(context.applicationContext).also { it.start() }
        }

        fun stop() {
            current?.stop()
            current = null
        }
    }
}
