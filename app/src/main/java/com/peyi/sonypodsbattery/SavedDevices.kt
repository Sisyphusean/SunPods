package com.peyi.sonypodsbattery

import android.bluetooth.BluetoothDevice
import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * One pair of Sony earbuds or headphones set up in SunPods.
 *
 * The first device (including any existing 1-device install upgrading to multi-device) keeps
 * [slot] empty so it reads and writes the original legacy preference and history file names with
 * zero migration risk. Any second or later device gets an isolated `d_<id>` slot for its own
 * battery state, settings, history, health log, Last Seen spot and BT addresses.
 */
data class SavedDevice(
    val id: String,
    val model: EarbudModel,
    val address: String? = null,
    val nickname: String? = null,
    val addedAt: Long = 0L,
    /** Empty for the primary/legacy slot; non-empty (`d_<id>`) for additional isolated devices. */
    val slot: String = ""
) {
    val label: String get() = nickname?.takeIf { it.isNotBlank() } ?: model.displayName
}

internal object SavedDevices {
    private const val PREFS = "saved_devices"
    private const val KEY_DEVICES = "devices"
    private const val KEY_ACTIVE_ID = "active_id"
    private const val KEY_MIGRATED = "migrated"
    private const val KEY_DISMISSED_MODEL = "dismissed_banner_model"

    private val lock = Any()

    fun prefs(context: Context): android.content.SharedPreferences =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    /** Ensures an existing 1-device install is registered seamlessly under the legacy empty slot. */
    fun ensureMigrated(context: Context): List<SavedDevice> = synchronized(lock) {
        val p = prefs(context)
        if (p.getBoolean(KEY_MIGRATED, false)) return parseList(p.getString(KEY_DEVICES, null))

        val ui = context.getSharedPreferences("sunpods_ui", Context.MODE_PRIVATE)
        val settingsRaw = context.getSharedPreferences("device_settings", Context.MODE_PRIVATE).getString("json", null)
        val settingsModelName = settingsRaw?.let {
            runCatching { JSONObject(it).optString("model").ifBlank { null } }.getOrNull()
        }
        val batteryPrefs = context.getSharedPreferences("battery_state", Context.MODE_PRIVATE)
        val hasLegacyBattery = batteryPrefs.getLong("updated_at", 0L) > 0L ||
            batteryPrefs.getInt("left", -1) in 0..100 ||
            File(context.filesDir, "battery_history.csv").exists()
        val chosen = EarbudModel.fromId(ui.getString("chosen_model", null))
        val detectedModel = EarbudModel.fromName(settingsModelName) ?: chosen
        val onboardingDone = ui.getBoolean("onboarding_done", false)

        if (onboardingDone || detectedModel != null || hasLegacyBattery) {
            val model = detectedModel ?: EarbudModel.WF_1000XM5
            val classic = context.getSharedPreferences("earbud_addresses", Context.MODE_PRIVATE)
                .getString("all", null)?.split(",")?.firstOrNull { it.isNotBlank() }
            val device = SavedDevice(
                id = model.id,
                model = model,
                address = classic,
                addedAt = System.currentTimeMillis(),
                slot = ""
            )
            saveRaw(p, listOf(device), device.id, migrated = true)
            return listOf(device)
        }

        saveRaw(p, emptyList(), null, migrated = true)
        return emptyList()
    }

    fun all(context: Context): List<SavedDevice> = ensureMigrated(context)

    fun hasMultiple(context: Context): Boolean = all(context).size >= 2

    fun activeId(context: Context): String? = synchronized(lock) {
        val list = ensureMigrated(context)
        if (list.isEmpty()) return null
        val saved = prefs(context).getString(KEY_ACTIVE_ID, null)
        if (saved != null && list.any { it.id == saved }) return saved
        return list.first().id
    }

    fun active(context: Context): SavedDevice? {
        val list = all(context)
        if (list.isEmpty()) return null
        val id = activeId(context)
        return list.firstOrNull { it.id == id } ?: list.first()
    }

    fun byId(context: Context, id: String?): SavedDevice? {
        if (id == null) return null
        return all(context).firstOrNull { it.id == id }
    }

    fun slotFor(context: Context, deviceId: String? = null): String {
        val device = if (deviceId != null) byId(context, deviceId) else active(context)
        return device?.slot ?: ""
    }

    fun scopedPrefsName(base: String, slot: String): String =
        if (slot.isEmpty()) base else "${base}__$slot"

    fun scopedFileName(baseFile: String, slot: String): String {
        if (slot.isEmpty()) return baseFile
        val dot = baseFile.lastIndexOf('.')
        return if (dot > 0) "${baseFile.substring(0, dot)}__$slot${baseFile.substring(dot)}" else "${baseFile}__$slot"
    }

    fun prefsName(context: Context, base: String, deviceId: String? = null): String =
        scopedPrefsName(base, slotFor(context, deviceId))

    fun fileName(context: Context, baseFile: String, deviceId: String? = null): String =
        scopedFileName(baseFile, slotFor(context, deviceId))

    fun classicOnlyKey(context: Context, deviceId: String? = null): String {
        val slot = slotFor(context, deviceId)
        return if (slot.isEmpty()) "classic_only" else "classic_only__$slot"
    }

    fun nextSlotFor(id: String, existing: List<SavedDevice>): String {
        val hasEmptySlot = existing.any { it.slot.isEmpty() }
        return if (existing.isEmpty() || !hasEmptySlot) "" else "d_${id.replace(Regex("[^a-zA-Z0-9_]"), "_")}"
    }

    fun findMatch(
        list: List<SavedDevice>,
        address: String? = null,
        model: EarbudModel? = null,
        knownAddressesForDevice: (SavedDevice) -> List<String> = { emptyList() }
    ): SavedDevice? {
        if (list.isEmpty()) return null
        if (!address.isNullOrBlank()) {
            list.firstOrNull { d ->
                d.address.equals(address, ignoreCase = true) ||
                    knownAddressesForDevice(d).any { it.equals(address, ignoreCase = true) }
            }?.let { return it }
        }
        if (model != null) {
            list.firstOrNull { it.model == model }?.let { return it }
        }
        return null
    }

    fun add(
        context: Context,
        model: EarbudModel,
        address: String? = null,
        nickname: String? = null,
        activate: Boolean = true
    ): SavedDevice = synchronized(lock) {
        val existing = ensureMigrated(context).toMutableList()
        if (!address.isNullOrBlank()) {
            existing.firstOrNull { it.address.equals(address, ignoreCase = true) }?.let { found ->
                if (activate) setActiveLocked(context, existing, found.id)
                return found
            }
        }
        val baseId = model.id
        val usedIds = existing.mapTo(mutableSetOf()) { it.id }
        var id = baseId
        var n = 2
        while (id in usedIds) {
            id = "${baseId}_$n"
            n++
        }
        val slot = nextSlotFor(id, existing)
        val device = SavedDevice(
            id = id,
            model = model,
            address = address?.takeIf { it.isNotBlank() },
            nickname = nickname?.trim()?.takeIf { it.isNotEmpty() },
            addedAt = System.currentTimeMillis(),
            slot = slot
        )
        existing += device
        val nextActive = if (activate) device.id else prefs(context).getString(KEY_ACTIVE_ID, null) ?: device.id
        saveRaw(prefs(context), existing, nextActive, migrated = true)
        prefs(context).edit().remove(KEY_DISMISSED_MODEL).apply()
        if (activate) EarbudModel.choose(context, device.model)
        return device
    }

    fun setActive(context: Context, id: String): SavedDevice? = synchronized(lock) {
        val list = ensureMigrated(context)
        return setActiveLocked(context, list, id)
    }

    private fun setActiveLocked(context: Context, list: List<SavedDevice>, id: String): SavedDevice? {
        val target = list.firstOrNull { it.id == id } ?: return null
        prefs(context).edit().putString(KEY_ACTIVE_ID, target.id).commit()
        EarbudModel.choose(context, target.model)
        return target
    }

    fun rename(context: Context, id: String, nickname: String?): List<SavedDevice> = synchronized(lock) {
        val clean = nickname?.trim()?.takeIf { it.isNotEmpty() }
        val updated = ensureMigrated(context).map { if (it.id == id) it.copy(nickname = clean) else it }
        val active = prefs(context).getString(KEY_ACTIVE_ID, null)
        saveRaw(prefs(context), updated, active, migrated = true)
        return updated
    }

    fun remove(context: Context, id: String): List<SavedDevice> = synchronized(lock) {
        val list = ensureMigrated(context)
        val removed = list.firstOrNull { it.id == id } ?: return list
        val remaining = list.filterNot { it.id == id }
        val curActive = prefs(context).getString(KEY_ACTIVE_ID, null)
        val nextActive = if (curActive == id) remaining.firstOrNull()?.id else curActive
        saveRaw(prefs(context), remaining, nextActive, migrated = true)
        clearSlotData(context, removed.slot)
        nextActive?.let { nid -> remaining.firstOrNull { it.id == nid }?.let { EarbudModel.choose(context, it.model) } }
        return remaining
    }

    fun findMatching(context: Context, address: String? = null, model: EarbudModel? = null): SavedDevice? =
        findMatch(all(context), address, model) { EarbudAddresses.load(context, it.id) }

    fun noteAddress(context: Context, id: String, address: String?) {
        if (address.isNullOrBlank()) return
        synchronized(lock) {
            val list = ensureMigrated(context)
            val target = list.firstOrNull { it.id == id } ?: return
            if (target.address.equals(address, ignoreCase = true)) return
            // Keep Classic / primary address if already recorded; otherwise set it.
            if (target.address != null) return
            val updated = list.map { if (it.id == id) it.copy(address = address) else it }
            saveRaw(prefs(context), updated, prefs(context).getString(KEY_ACTIVE_ID, null), migrated = true)
        }
    }

    /** Switches active device when an already-saved device connects or is picked on A2DP/LE Audio. */
    fun activateMatching(context: Context, address: String?, modelName: String?): SavedDevice? {
        val model = EarbudModel.fromName(modelName)
        val match = findMatching(context, address, model) ?: return null
        if (activeId(context) != match.id) {
            setActive(context, match.id)
        } else {
            EarbudModel.noteModelName(match.model.displayName)
        }
        noteAddress(context, match.id, address)
        return match
    }

    @Suppress("MissingPermission")
    fun activateMatching(context: Context, device: BluetoothDevice?): SavedDevice? {
        if (device == null) return null
        val name = runCatching { device.name }.getOrNull()
        val addr = runCatching { device.address }.getOrNull()
        return activateMatching(context, addr, name)
    }

    fun dismissedBannerModel(context: Context): String? =
        prefs(context).getString(KEY_DISMISSED_MODEL, null)

    fun dismissBannerModel(context: Context, model: EarbudModel) {
        prefs(context).edit().putString(KEY_DISMISSED_MODEL, model.id).apply()
    }

    fun clearAll(context: Context, commit: Boolean = false) {
        synchronized(lock) {
            val list = parseList(prefs(context).getString(KEY_DEVICES, null))
            list.forEach { clearSlotData(context, it.slot) }
            val editor = prefs(context).edit().clear()
            if (commit) editor.commit() else editor.apply()
        }
    }

    private fun clearSlotData(context: Context, slot: String) {
        val prefBases = listOf("battery_state", "device_settings", "last_seen", "earbud_addresses", "battery_health")
        prefBases.forEach { base ->
            val name = if (slot.isEmpty()) base else "${base}__$slot"
            context.getSharedPreferences(name, Context.MODE_PRIVATE).edit().clear().commit()
        }
        val conn = context.getSharedPreferences("sunpods_connection", Context.MODE_PRIVATE)
        val ck = if (slot.isEmpty()) "classic_only" else "classic_only__$slot"
        conn.edit().remove(ck).apply()
        listOf("battery_history.csv", "battery_health.csv").forEach { baseFile ->
            val fname = if (slot.isEmpty()) baseFile else {
                val dot = baseFile.lastIndexOf('.')
                "${baseFile.substring(0, dot)}__$slot${baseFile.substring(dot)}"
            }
            File(context.filesDir, fname).delete()
        }
    }

    private fun parseList(raw: String?): List<SavedDevice> {
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            val a = JSONArray(raw)
            buildList {
                for (i in 0 until a.length()) {
                    val o = a.getJSONObject(i)
                    val model = EarbudModel.fromId(o.optString("model")) ?: continue
                    val id = o.optString("id").takeIf { it.isNotBlank() } ?: continue
                    add(
                        SavedDevice(
                            id = id,
                            model = model,
                            address = o.optString("address").ifBlank { null },
                            nickname = o.optString("nickname").ifBlank { null },
                            addedAt = o.optLong("addedAt", 0L),
                            slot = o.optString("slot", "")
                        )
                    )
                }
            }
        }.getOrDefault(emptyList())
    }

    private fun saveRaw(
        p: android.content.SharedPreferences,
        list: List<SavedDevice>,
        activeId: String?,
        migrated: Boolean
    ) {
        val arr = JSONArray()
        for (d in list) {
            arr.put(
                JSONObject()
                    .put("id", d.id)
                    .put("model", d.model.id)
                    .apply {
                        d.address?.let { put("address", it) }
                        d.nickname?.let { put("nickname", it) }
                    }
                    .put("addedAt", d.addedAt)
                    .put("slot", d.slot)
            )
        }
        val e = p.edit()
            .putString(KEY_DEVICES, arr.toString())
            .putBoolean(KEY_MIGRATED, migrated)
        if (activeId != null) e.putString(KEY_ACTIVE_ID, activeId) else e.remove(KEY_ACTIVE_ID)
        e.commit()
    }
}
