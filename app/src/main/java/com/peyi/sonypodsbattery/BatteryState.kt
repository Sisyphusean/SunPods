package com.peyi.sonypodsbattery

import android.content.Context

data class BatteryState(
    val left: Int? = null,
    val right: Int? = null,
    val case: Int? = null,
    val leftCharging: Boolean = false,
    val rightCharging: Boolean = false,
    val caseCharging: Boolean = false,
    val listeningMode: ListeningMode? = null,
    val ambientLevel: Int = 20,
    val focusOnVoice: Boolean = false,
    val updatedAt: Long = 0L,
    val lastCheckedAt: Long = 0L,
    val status: String = "Ready"
) {
    fun hasReadingOrModeChangeFrom(previous: BatteryState): Boolean =
        left != previous.left ||
            right != previous.right ||
            case != previous.case ||
            leftCharging != previous.leftCharging ||
            rightCharging != previous.rightCharging ||
            caseCharging != previous.caseCharging ||
            listeningMode != previous.listeningMode ||
            ambientLevel != previous.ambientLevel ||
            focusOnVoice != previous.focusOnVoice
}

object BatteryStore {
    private const val PREFS = "battery_state"

    /** The saved battery values; listen to it to see refreshes made anywhere in the app. */
    fun prefs(context: Context, deviceId: String? = null): android.content.SharedPreferences =
        context.getSharedPreferences(SavedDevices.prefsName(context, PREFS, deviceId), Context.MODE_PRIVATE)

    fun load(context: Context, deviceId: String? = null): BatteryState {
        val p = prefs(context, deviceId)
        fun level(key: String) = p.getInt(key, -1).takeIf { it in 0..100 }
        return BatteryState(
            left = level("left"), right = level("right"), case = level("case"),
            leftCharging = p.getBoolean("left_charging", false),
            rightCharging = p.getBoolean("right_charging", false),
            caseCharging = p.getBoolean("case_charging", false),
            listeningMode = ListeningMode.fromStored(p.getString("listening_mode", null)),
            ambientLevel = p.getInt("ambient_level", 20).coerceIn(1, 20),
            focusOnVoice = p.getBoolean("focus_on_voice", false),
            updatedAt = p.getLong("updated_at", 0L),
            lastCheckedAt = p.getLong("last_checked_at", 0L),
            status = p.getString("status", "Ready") ?: "Ready"
        )
    }

    fun save(context: Context, state: BatteryState, deviceId: String? = null) {
        prefs(context, deviceId).edit().apply {
            fun putLevel(key: String, value: Int?) {
                if (value == null) remove(key) else putInt(key, value)
            }
            putLevel("left", state.left); putLevel("right", state.right); putLevel("case", state.case)
            putBoolean("left_charging", state.leftCharging)
            putBoolean("right_charging", state.rightCharging)
            putBoolean("case_charging", state.caseCharging)
            if (state.listeningMode == null) remove("listening_mode") else putString("listening_mode", state.listeningMode.name)
            putInt("ambient_level", state.ambientLevel)
            putBoolean("focus_on_voice", state.focusOnVoice)
            putLong("updated_at", state.updatedAt)
            putLong("last_checked_at", state.lastCheckedAt)
            putString("status", state.status)
        }.apply()
        BatteryHistory.record(context, state, deviceId)
    }

    /** The case reports its level only when the earbuds come out of it, so note when that was. */
    fun markCaseFresh(context: Context, at: Long = System.currentTimeMillis(), deviceId: String? = null) =
        prefs(context, deviceId).edit().putLong("case_at", at).apply()

    fun caseAt(context: Context, deviceId: String? = null): Long =
        prefs(context, deviceId).getLong("case_at", 0L)

    fun clearAll(context: Context, commit: Boolean = false, deviceId: String? = null) {
        val editor = prefs(context, deviceId).edit().clear()
        if (commit) editor.commit() else editor.apply()
    }

    fun clearBatteryValues(context: Context, status: String = "Earbuds disconnected", deviceId: String? = null) {
        save(
            context,
            load(context, deviceId).copy(
                left = null,
                right = null,
                case = null,
                leftCharging = false,
                rightCharging = false,
                caseCharging = false,
                status = status
            ),
            deviceId = deviceId
        )
    }
}

object DiagnosticsStore {
    private const val PREFS = "diagnostics"
    private const val KEY = "events"

    fun add(context: Context, message: String) {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val current = prefs.getString(KEY, "").orEmpty().lineSequence().filter { it.isNotBlank() }.toMutableList()
        val last = current.lastOrNull()?.substringAfter(": ", "")
        val repeat = Regex("^(.*) \\(x(\\d+)\\)$").matchEntire(last.orEmpty())
        when {
            last == message -> current[current.lastIndex] = "${System.currentTimeMillis()}: $message (x2)"
            repeat != null && repeat.groupValues[1] == message ->
                current[current.lastIndex] = "${System.currentTimeMillis()}: $message (x${repeat.groupValues[2].toInt() + 1})"
            else -> current += "${System.currentTimeMillis()}: $message"
        }
        android.util.Log.i("SunPods", message)
        prefs.edit().putString(KEY, current.takeLast(40).joinToString("\n")).apply()
    }

    fun text(context: Context): String = buildString {
        appendLine("SunPods diagnostics")
        appendLine("Android ${android.os.Build.VERSION.RELEASE} (API ${android.os.Build.VERSION.SDK_INT})")
        appendLine("App ${SunpodsInfo.VERSION}")
        appendLine("Phone LE Audio: ${LeAudio.support(context)}")
        SettingsStore.load(context).let { s -> appendLine("Earbuds: ${s.modelName ?: "unknown"} ${s.firmware.orEmpty()}") }
        appendLine(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "No events yet"))
        ProtocolCapture.attach(context)
        append(ProtocolCapture.text())
    }
}
