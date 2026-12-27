package com.peyi.sonypodsbattery

/*
 * WH-1000XM4 settings over Sony's older MDR v1 protocol (docs/protocol/wh1000xm4_profile.md,
 * section 5). Same shape as v2 (GET c, RET c+1, SET c+2, NTFY c+3) with other inquired types and
 * field orders. Values are not inverted: 01 = on, 00 = off.
 *
 *   EQ             56 01 -> 57 01 [preset 06 clearBass b1..b5]   SET 58 01 [preset 00], 58 01 [ff 06 values]
 *   priority       e6 01 -> e7 01 [00 v] 00 sound, 01 stable     SET e8 01 [00 v]
 *   DSEE           e6 02 -> e7 02 [00 v] 00 off, 01 auto         SET e8 02 [00 v]   (01 and 02 swapped from v2)
 *   pause          f6 03 -> f7 03 [00 v]                         SET f8 03 [00 v]
 *   auto off       f0 04 -> f1 04 [n e..]; f6 04 -> f7 04 [01 active time]   SET f8 04 [01 active time]
 *   Speak-to-Chat  f6 05 -> f7 05 [x v]                          SET f8 05 [01 v]
 *                  fa 05 -> fb 05 [00 sens focus time]           SET fc 05 [00 sens focus time]
 *   general        d0 dX 01 -> d1 dX [fmt L title L summary type ...]   d6 dX -> d7 dX [type v]   SET d8 dX [type v]
 *   volume         a6 01 20 -> a7 01 20 [vol 0..30]               SET a8 01 20 [vol]
 *   power off      22 00 01
 *
 * Nothing here falls back to the v2 code: SonyFeatures sends every call on a v1 session here.
 */
internal object SonyFeaturesV1 {
    private const val INFO_MODEL = 0x01
    private const val INFO_FIRMWARE = 0x02
    private const val COMMON_GET_CODEC = 0x18
    private const val EQ_GET = 0x56
    private const val AUDIO_GET = 0xe6
    private const val SYSTEM_GET_CAPABILITY = 0xf0
    private const val SYSTEM_GET = 0xf6
    private const val SYSTEM_GET_EXT = 0xfa
    private const val GS_GET_CAPABILITY = 0xd0
    private const val GS_GET = 0xd6
    private const val PLAY_GET = 0xa6

    // Inquired types
    private const val EQ = 0x01
    private const val CONNECTION_MODE = 0x01
    private const val UPSCALING = 0x02
    private const val CONTROL_BY_WEARING = 0x03
    private const val AUTO_POWER_OFF = 0x04
    private const val SMART_TALKING = 0x05
    private const val SMART_TALKING_ON_OFF = 0x01
    private const val PLAYBACK = 0x01
    private const val VOLUME = 0x20

    private const val ON = 0x01
    private const val OFF = 0x00
    private const val GS_BOOLEAN = 0x01
    private const val GS_LIST = 0x02
    private const val LANGUAGE_ENGLISH = 0x01
    private const val EQ_BAND_COUNT = 6
    private const val EQ_OFFSET = 10
    /** Custom bands go to the preset in use. */
    private const val KEEP_PRESET = 0xff

    const val CUSTOM_BUTTON_KEY = "ASSIGNABLE_KEY_SETTING"
    /** General settings the headphones only change after the app confirms an alert (they reconnect). */
    private val GS_CONFIRMED = setOf("MULTIPOINT_SETTING")

    fun readAll(s: SonyBatteryClient.SonySession, previous: DeviceSettings): DeviceSettings {
        val model = SonyFeatures.readString(s, INFO_MODEL)
        // Another model, or settings saved from a v2 pair: nothing saved for them applies.
        var r = if (!previous.mdrV1 || (model != null && previous.modelName != null && model != previous.modelName)) DeviceSettings(mdrV1 = true) else previous
        r = r.copy(modelName = model ?: r.modelName, mdrV1 = true, leModeSupported = false)
        s.functions()?.let { f -> r = r.copy(functions1 = f.encode1(), functions2 = null) }
        r = r.copy(firmware = SonyFeatures.readString(s, INFO_FIRMWARE) ?: r.firmware)
        r = r.copy(colorCode = SonyFeatures.readColor(s) ?: r.colorCode)
        if (r.has(Feature.CODEC)) r = readCodec(s, r)
        if (r.lists(FnV1.PRESET_EQ)) r = readEq(s, r)
        if (r.has(Feature.DSEE)) r = readDsee(s, r)
        if (r.lists(FnV1.CONNECTION_MODE)) r = readPriority(s, r)
        if (r.has(Feature.SPEAK_TO_CHAT)) r = readSpeakToChat(s, r)
        // Wind Noise Reduction shows as a switch under noise cancelling; in Ambient Sound the
        // headphones don't say, so the last known choice stays.
        if (r.has(Feature.WIND_REDUCTION)) r = r.copy(windAuto = s.readMode()?.windAuto ?: r.windAuto ?: false)
        if (r.has(Feature.PAUSE_WHEN_REMOVED)) r = readPause(s, r)
        if (r.has(Feature.AUTO_OFF_WHEN_REMOVED)) r = readAutoOff(s, r)
        r = readGeneral(s, r)
        if (r.has(Feature.VOICE_PROMPTS)) r = readPrompts(s, r)
        return r.copy(readAt = System.currentTimeMillis())
    }

    /** In the headphones' own list, or the list isn't known yet. */
    private fun DeviceSettings.lists(code: Int) = functions?.let { code in it.table1 } ?: true

    // ---- readers ----

    fun readCodec(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        // 18 00 -> 19 00 [codec]
        val p = s.request(bytes(COMMON_GET_CODEC, 0x00)) ?: return r
        if (p.size < 3) return r
        return r.copy(codec = SonyFeatures.codecName(u(p[2])))
    }

    private fun readEq(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val p = s.request(bytes(EQ_GET, EQ)) ?: return r
        if (p.size < 3) return r
        val preset = u(p[2])
        if (p.size >= 4 + EQ_BAND_COUNT && u(p[3]) >= EQ_BAND_COUNT) {
            val values = (0 until EQ_BAND_COUNT).map { (u(p[4 + it]) - EQ_OFFSET).coerceIn(-10, 10) }
            return r.copy(eqPresetCode = preset, clearBass = values[0], bands = values.drop(1))
        }
        return r.copy(eqPresetCode = preset)
    }

    private fun readDsee(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val p = s.request(bytes(AUDIO_GET, UPSCALING)) ?: return r
        return if (p.size >= 4) r.copy(dseeOn = u(p[3]) == ON) else r
    }

    private fun readPriority(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val p = s.request(bytes(AUDIO_GET, CONNECTION_MODE), 1_000) ?: return r
        if (p.size < 4) return r
        return r.copy(priority = ConnectionPriority.from(u(p[3])) ?: r.priority)
    }

    private fun readSpeakToChat(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        var next = r
        // [f7 05 x v]: x is 00 or 01 depending on whom you ask; v 01 = on.
        s.request(bytes(SYSTEM_GET, SMART_TALKING))?.let { p ->
            if (p.size >= 4) next = next.copy(speakToChat = u(p[3]) == ON)
        }
        // [fb 05 00 sensitivity voiceFocus time]
        s.request(bytes(SYSTEM_GET_EXT, SMART_TALKING))?.let { p ->
            if (p.size >= 6) next = next.copy(
                speakToChatSensitivity = SpeakToChatSensitivity.from(u(p[3])) ?: next.speakToChatSensitivity,
                speakToChatTimeout = SpeakToChatTimeout.from(u(p[5])) ?: next.speakToChatTimeout
            )
        }
        return next
    }

    private fun readPause(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        val p = s.request(bytes(SYSTEM_GET, CONTROL_BY_WEARING)) ?: return r
        return if (p.size >= 4) r.copy(pauseWhenRemoved = u(p[3]) == ON) else r
    }

    private fun readAutoOff(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        // The options never change for a pair, so ask once: [f1 04 n option...]. The WH-1000XM4
        // offers only "when removed" (10) and off (11); others have times (00 to 03).
        val options = r.autoOffOptions ?: s.request(bytes(SYSTEM_GET_CAPABILITY, AUTO_POWER_OFF), timeoutMs = 700)
            ?.takeIf { it.size >= 3 && it.size >= 3 + u(it[2]) }?.let { c -> (0 until u(c[2])).map { u(c[3 + it]) } }
        // [f7 04 01 active time]
        val p = s.request(bytes(SYSTEM_GET, AUTO_POWER_OFF))?.takeIf { it.size >= 4 } ?: return r.copy(autoOffOptions = options)
        val active = u(p[3])
        return r.copy(
            autoOffWhenRemoved = active == AutoOff.WHEN_REMOVED,
            autoOffCode = active,
            autoOffTime = if (p.size >= 5) u(p[4]) else r.autoOffTime,
            autoOffOptions = options
        )
    }

    private fun readPrompts(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings =
        r.copy(promptsOn = VoicePrompts.read(s, false).on ?: r.promptsOn)

    /** A v1 general setting's description. */
    private data class GeneralInfo(val key: String, val type: Int, val options: List<String>)

    /**
     * [d1 slot fmt L title L summary type ...]; a list (type 02) goes on with [n {fmt L title L summary}*n].
     * Unlike v2, the title comes before the type, and a list names its choices.
     */
    private fun parseGeneral(p: ByteArray): GeneralInfo? = runCatching {
        var i = 3
        fun text(): String {
            val n = u(p[i])
            val t = String(p, i + 1, n, Charsets.US_ASCII).trim()
            i += 1 + n
            return t
        }
        val key = text()
        text() // summary
        val type = u(p[i++])
        val options = if (type == GS_LIST) List(u(p[i++])) { i++; text().also { text() } } else emptyList()
        GeneralInfo(key, type, options).takeIf { key.isNotBlank() }
    }.getOrNull()

    /**
     * Asks each general setting the headphones list what it is once (touch panel, multipoint, the
     * CUSTOM button), by its name rather than its slot, then reads the current values.
     */
    private fun readGeneral(s: SonyBatteryClient.SonySession, r: DeviceSettings): DeviceSettings {
        var next = r
        if (next.general == null) {
            val slots = next.functions?.let { f -> FnV1.GENERAL_SETTINGS.filter { it in f.table1 } } ?: FnV1.GENERAL_SETTINGS
            val switches = mutableListOf<GeneralSetting>()
            for (slot in slots) {
                val info = s.request(bytes(GS_GET_CAPABILITY, slot, LANGUAGE_ENGLISH), timeoutMs = 600)?.let(::parseGeneral) ?: continue
                when {
                    info.type == GS_BOOLEAN -> switches += GeneralSetting(slot, info.key, null)
                    info.type == GS_LIST && info.key == CUSTOM_BUTTON_KEY && info.options.isNotEmpty() ->
                        next = next.copy(customButtonSlot = slot, customButtonOptions = info.options)
                }
            }
            next = next.copy(general = switches)
        }
        next = next.copy(general = next.general?.map { g -> g.copy(on = readSwitch(s, g.slot) ?: g.on) })
        if (next.customButtonOptions != null) next = next.copy(customButton = readChoice(s, next.customButtonSlot) ?: next.customButton)
        return next
    }

    /** [d7 slot 01 v], 01 = on. */
    private fun readSwitch(s: SonyBatteryClient.SonySession, slot: Int): Boolean? {
        val p = s.request(bytes(GS_GET, slot))?.takeIf { it.size >= 4 && u(it[2]) == GS_BOOLEAN } ?: return null
        return when (u(p[3])) { ON -> true; OFF -> false; else -> null }
    }

    /** [d7 slot 02 index]. */
    private fun readChoice(s: SonyBatteryClient.SonySession, slot: Int): Int? =
        s.request(bytes(GS_GET, slot))?.takeIf { it.size >= 4 && u(it[2]) == GS_LIST }?.let { u(it[3]) }

    /** Headset volume, 0 to 30: a6 01 20 -> a7 01 20 [volume]. */
    fun readVolume(s: SonyBatteryClient.SonySession): Int? =
        s.request(bytes(PLAY_GET, PLAYBACK, VOLUME), timeoutMs = 700, sub = VOLUME.toByte())?.takeIf { it.size >= 4 }?.let { u(it[3]) }

    // ---- writers (each returns settings re-read from the headphones) ----

    fun setVolume(s: SonyBatteryClient.SonySession, volume: Int): Boolean =
        s.command(bytes(PLAY_GET + 2, PLAYBACK, VOLUME, volume.coerceIn(0, 30)))

    fun setEqPreset(s: SonyBatteryClient.SonySession, r: DeviceSettings, preset: EqPreset): DeviceSettings {
        val ok = s.command(bytes(EQ_GET + 2, EQ, preset.code, 0x00))
        return readEq(s, if (ok) r.copy(eqPresetCode = preset.code) else r)
    }

    /**
     * Custom bands go to the preset in use ([58 01 ff 06 values], as Gadgetbridge sends them), so
     * a fixed preset is swapped for Manual first, as Sony's app does.
     */
    fun setEqBands(s: SonyBatteryClient.SonySession, r: DeviceSettings, clearBass: Int, bands: List<Int>): DeviceSettings {
        require(bands.size == 5) { "MDR v1 headphones have five EQ bands" }
        if (r.eqPreset?.isCustomisable != true) s.command(bytes(EQ_GET + 2, EQ, EqPreset.MANUAL.code, 0x00))
        val values = (listOf(clearBass) + bands).map { it.coerceIn(-10, 10) + EQ_OFFSET }
        val ok = s.command(bytes(EQ_GET + 2, EQ, KEEP_PRESET, EQ_BAND_COUNT, *values.toIntArray()))
        return readEq(s, if (ok) r.copy(clearBass = clearBass, bands = bands) else r)
    }

    fun setDsee(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings {
        val ok = s.command(bytes(AUDIO_GET + 2, UPSCALING, 0x00, if (on) ON else OFF))
        return readDsee(s, if (ok) r.copy(dseeOn = on) else r)
    }

    fun setPriority(s: SonyBatteryClient.SonySession, r: DeviceSettings, priority: ConnectionPriority): DeviceSettings {
        // The headphones may ask to confirm (alert 01, the connection restarts in the new mode).
        s.withConfirmation(timeoutMs = 1_200) { s.command(bytes(AUDIO_GET + 2, CONNECTION_MODE, 0x00, priority.code)) }
        return runCatching { readPriority(s, r) }.getOrDefault(r.copy(priority = priority))
    }

    fun setSpeakToChat(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings {
        val ok = s.command(bytes(SYSTEM_GET + 2, SMART_TALKING, SMART_TALKING_ON_OFF, if (on) ON else OFF))
        return readSpeakToChat(s, if (ok) r.copy(speakToChat = on) else r)
    }

    /** Voice Focus during a chat is sent back as the headphones report it. */
    fun setSpeakToChatConfig(
        s: SonyBatteryClient.SonySession,
        r: DeviceSettings,
        sensitivity: SpeakToChatSensitivity,
        timeout: SpeakToChatTimeout
    ): DeviceSettings {
        val now = s.request(bytes(SYSTEM_GET_EXT, SMART_TALKING))?.takeIf { it.size >= 6 }
            ?: throw EarbudsUnavailableException("Couldn't load Speak-to-Chat. Make sure your ${EarbudModel.active.noun} are connected and try again.")
        val ok = s.command(bytes(SYSTEM_GET_EXT + 2, SMART_TALKING, 0x00, sensitivity.code, u(now[4]), timeout.code))
        return readSpeakToChat(s, if (ok) r.copy(speakToChatSensitivity = sensitivity, speakToChatTimeout = timeout) else r)
    }

    /** Wind Noise Reduction stands in for noise cancelling; outside noise cancelling it waits for the next time. */
    fun setWindReduction(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings {
        val now = s.readMode() ?: throw EarbudsUnavailableException("Couldn't read noise control. Make sure your ${EarbudModel.active.noun} are connected and try again.")
        if (now.mode == ListeningMode.NOISE_CANCELLING) s.setAmbientSoundMode(ListeningMode.NOISE_CANCELLING, now.ambientLevel, now.focusOnVoice, windAuto = on)
        else s.keepWind(on)
        return r.copy(windAuto = s.readMode()?.windAuto ?: on)
    }

    fun setPauseWhenRemoved(s: SonyBatteryClient.SonySession, r: DeviceSettings, on: Boolean): DeviceSettings {
        val ok = s.command(bytes(SYSTEM_GET + 2, CONTROL_BY_WEARING, 0x00, if (on) ON else OFF))
        return readPause(s, if (ok) r.copy(pauseWhenRemoved = on) else r)
    }

    /** Sets the option in force ([AutoOff] codes; v1 has no 15 minutes); the time last chosen goes back too. */
    fun setAutoOffOption(s: SonyBatteryClient.SonySession, r: DeviceSettings, code: Int): DeviceSettings {
        val time = if (code in AutoOff.TIMES) code else r.autoOffTime ?: 0x00
        val ok = s.command(bytes(SYSTEM_GET + 2, AUTO_POWER_OFF, 0x01, code, time))
        return readAutoOff(s, if (ok) r.copy(autoOffCode = code, autoOffTime = time, autoOffWhenRemoved = code == AutoOff.WHEN_REMOVED) else r)
    }

    fun setGeneral(s: SonyBatteryClient.SonySession, r: DeviceSettings, slot: Int, on: Boolean): DeviceSettings {
        val write = { s.command(bytes(GS_GET + 2, slot, GS_BOOLEAN, if (on) ON else OFF)); Unit }
        // Connect to Two Devices makes the headphones reconnect, so they wait for the app to confirm.
        if (r.general?.firstOrNull { it.slot == slot }?.key in GS_CONFIRMED) s.withConfirmation(timeoutMs = 3_000) { write() } else write()
        // They may drop the link to apply it, so a failed read keeps the value just set.
        val value = runCatching { readSwitch(s, slot) }.getOrNull()
        return r.copy(general = r.general?.map { if (it.slot == slot) it.copy(on = value ?: on) else it })
    }

    /**
     * What the CUSTOM button does ([index] into [DeviceSettings.customButtonOptions]). The headphones
     * confirm with alert 02 and restart to apply it, so the link drops; what was set is kept.
     */
    fun setCustomButton(s: SonyBatteryClient.SonySession, r: DeviceSettings, index: Int): DeviceSettings {
        s.withConfirmation(timeoutMs = 3_000) { s.command(bytes(GS_GET + 2, r.customButtonSlot, GS_LIST, index)) }
        val now = runCatching { readChoice(s, r.customButtonSlot) }.getOrNull()
        return r.copy(customButton = now ?: index)
    }

    /** Turns the headphones off: COMMON_SET_POWER_OFF [00 fixed, 01 by the user]. No reply; the link drops. */
    fun powerOff(s: SonyBatteryClient.SonySession) {
        s.send(bytes(0x22, 0x00, 0x01))
    }

    private fun bytes(vararg values: Int) = ByteArray(values.size) { values[it].toByte() }
    private fun u(value: Byte) = value.toInt() and 0xff
}

/** The WH-1000XM4's CUSTOM button choices, by Sony's key. */
internal object CustomButton {
    fun label(key: String): String = when {
        key.endsWith("NCASM") -> "Noise Control"
        key.endsWith("GOOGLE_ASSISTANT") -> "Google Assistant"
        key.endsWith("AMAZON_ALEXA") -> "Amazon Alexa"
        else -> key.removePrefix("ASSIGNABLE_KEY_ELEM_").lowercase().replace('_', ' ').replaceFirstChar { it.uppercase() }
    }

    fun detail(key: String, model: EarbudModel = EarbudModel.active): String? = when {
        key.endsWith("NCASM") -> if (model == EarbudModel.WH_H910N) "Switches noise control."
            else "Switches noise control. Hold it to optimise noise cancelling."
        key.endsWith("GOOGLE_ASSISTANT") -> "Talk to Google Assistant from your headphones"
        key.endsWith("AMAZON_ALEXA") -> "Talk to Alexa from your headphones"
        else -> null
    }
}
