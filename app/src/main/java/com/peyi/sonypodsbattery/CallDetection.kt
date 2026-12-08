package com.peyi.sonypodsbattery

import android.media.AudioManager
import android.media.MediaRecorder

/**
 * Distinguishes real phone/VoIP calls from keyboard voice dictation or Google Rambler
 * when Android enters [AudioManager.MODE_IN_COMMUNICATION].
 *
 * Dictation apps (Gboard, Google Assistant, etc.) open the mic with
 * [MediaRecorder.AudioSource.VOICE_RECOGNITION] or [MediaRecorder.AudioSource.MIC],
 * while VoIP/telephony stacks use [MediaRecorder.AudioSource.VOICE_COMMUNICATION].
 */
internal object CallDetection {

    /**
     * @param audioMode       current [AudioManager] mode value.
     * @param recordingSources [clientAudioSource] values from active recording configurations.
     * @return `true` when the mode most likely represents a real call.
     */
    fun isRealCall(audioMode: Int, recordingSources: List<Int>): Boolean {
        if (audioMode == AudioManager.MODE_IN_CALL) return true
        if (audioMode != AudioManager.MODE_IN_COMMUNICATION) return false

        if (recordingSources.contains(MediaRecorder.AudioSource.VOICE_COMMUNICATION)) return true

        if (recordingSources.isNotEmpty() &&
            recordingSources.all { it == MediaRecorder.AudioSource.VOICE_RECOGNITION || it == MediaRecorder.AudioSource.MIC }
        ) return false

        // Safe fallback when an OEM hides active recording configs.
        return true
    }

    /**
     * Convenience overload that reads the current [AudioManager] state directly.
     *
     * @return `false` when [audio] is `null`, otherwise delegates to [isRealCall].
     */
    fun isRealCall(audio: AudioManager?): Boolean {
        if (audio == null) return false
        val sources = runCatching {
            audio.activeRecordingConfigurations.map { it.clientAudioSource }
        }.getOrDefault(emptyList())
        return isRealCall(audio.mode, sources)
    }
}
