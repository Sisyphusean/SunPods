package com.peyi.sonypodsbattery

import android.content.Context
import androidx.glance.GlanceId

/** Per-widget device pin (`null` = Follow active device, matching single-device behavior). */
internal object WidgetDevicePrefs {
    private const val PREFS = "widget_devices"
    private const val KEY_PENDING_ID = "pending_pin_id"
    private const val KEY_PENDING_AT = "pending_pin_at"

    private fun p(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun setPendingPin(context: Context, deviceId: String?) {
        val e = p(context).edit().putLong(KEY_PENDING_AT, System.currentTimeMillis())
        if (deviceId == null) e.remove(KEY_PENDING_ID) else e.putString(KEY_PENDING_ID, deviceId)
        e.apply()
    }

    fun claimOrGet(context: Context, glanceId: GlanceId): String? {
        val prefs = p(context)
        val key = "pin_${glanceId}"
        if (prefs.contains(key)) return prefs.getString(key, null)?.takeIf { SavedDevices.byId(context, it) != null }
        val pendingAt = prefs.getLong(KEY_PENDING_AT, 0L)
        if (System.currentTimeMillis() - pendingAt <= 60_000L) {
            val pendingId = prefs.getString(KEY_PENDING_ID, null)
            prefs.edit()
                .putString(key, pendingId ?: "")
                .remove(KEY_PENDING_ID)
                .remove(KEY_PENDING_AT)
                .apply()
            return pendingId?.takeIf { SavedDevices.byId(context, it) != null }
        }
        return null
    }
}

/** What a widget shows: live levels when the earbuds are really connected, else the last reading. */
internal data class WidgetSnapshot(val connected: Boolean, val state: BatteryState, val last: BatterySample?, val model: EarbudModel)

internal fun widgetSnapshot(context: Context, pinnedDeviceId: String? = null): WidgetSnapshot {
    val pinned = pinnedDeviceId?.let { SavedDevices.byId(context, it) }
    val activeId = SavedDevices.activeId(context)
    val deviceId = pinned?.id ?: activeId
    val model = pinned?.model ?: EarbudModel.current(context)
    val state = BatteryStore.load(context, deviceId)
    val hasLevels = state.left != null || state.right != null
    // Saved levels are not proof of a connection: a missed disconnect broadcast leaves them behind.
    // Ask Bluetooth directly each time the widget draws.
    val isActiveWidget = pinned == null || pinned.id == activeId
    val linkUp = when {
        isActiveWidget -> audioLinkUp(context)
        SimMode.active(context) -> SimMode.isConnected(context) && SimMode.model(context) == pinned.model
        else -> runCatching {
            val a2dpMatch = A2dpConnectionHelper.connectedNow().any {
                runCatching { pinned.model.matches(it.name) }.getOrDefault(false)
            }
            val leMatch = pinned.model.supportsLeAudio && LeAudio.anyConnected(context) &&
                LeAudio.connectedEarbuds(context).any {
                    runCatching { pinned.model.matches(it.name) }.getOrDefault(false)
                }
            a2dpMatch || leMatch
        }.getOrDefault(false)
    }
    if (hasLevels && !linkUp && isActiveWidget) {
        DiagnosticsStore.add(context, "Widget: levels saved but no audio link; showing not connected")
        BatteryStore.clearBatteryValues(context, deviceId = deviceId)
    }
    val connected = hasLevels && linkUp
    val last = if (connected) null else {
        val logged = BatteryHistory.load(context, System.currentTimeMillis() - 14L * 86_400_000, deviceId = deviceId).lastOrNull()
        val saved = if (hasLevels) BatterySample(state.updatedAt, state.left, state.right, state.case, false, false, false) else null
        listOfNotNull(logged, saved).maxByOrNull { it.time }
    }
    return WidgetSnapshot(connected, if (connected) state else BatteryStore.load(context, deviceId), last, model)
}

internal fun agoShort(time: Long): String {
    val minutes = ((System.currentTimeMillis() - time) / 60_000).coerceAtLeast(0)
    return when {
        minutes < 1 -> "just now"
        minutes < 60 -> "$minutes min ago"
        minutes < 48 * 60 -> "${minutes / 60} hr ago"
        else -> "${minutes / (24 * 60)} days ago"
    }
}
