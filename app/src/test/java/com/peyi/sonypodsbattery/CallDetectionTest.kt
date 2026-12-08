package com.peyi.sonypodsbattery

import android.media.AudioManager
import android.media.MediaRecorder
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CallDetectionTest {

    @Test
    fun callDetection_filtersRamblerDictation_and_allowsRealCalls() {
        assertTrue(CallDetection.isRealCall(AudioManager.MODE_IN_CALL, emptyList()))
        assertTrue(CallDetection.isRealCall(AudioManager.MODE_IN_CALL, listOf(MediaRecorder.AudioSource.VOICE_RECOGNITION)))
        assertFalse(CallDetection.isRealCall(AudioManager.MODE_IN_COMMUNICATION, listOf(MediaRecorder.AudioSource.VOICE_RECOGNITION)))
        assertFalse(CallDetection.isRealCall(AudioManager.MODE_IN_COMMUNICATION, listOf(MediaRecorder.AudioSource.MIC)))
        assertTrue(CallDetection.isRealCall(AudioManager.MODE_IN_COMMUNICATION, listOf(MediaRecorder.AudioSource.VOICE_COMMUNICATION)))
        assertTrue(CallDetection.isRealCall(AudioManager.MODE_IN_COMMUNICATION, emptyList()))
        assertFalse(CallDetection.isRealCall(AudioManager.MODE_NORMAL, listOf(MediaRecorder.AudioSource.VOICE_COMMUNICATION)))
    }
}
