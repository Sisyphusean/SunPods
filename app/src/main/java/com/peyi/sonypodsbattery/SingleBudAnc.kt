package com.peyi.sonypodsbattery

import android.content.Context
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.update

/**
 * Guards against the listening mode dropping to Ambient/Off when only one earbud is in use,
 * restoring Noise Cancelling once per single-bud session with a cooldown between restores.
 */
class SingleBudAncGuard(private val cooldownMs: Long = 4_000L) {

    enum class Decision { NONE, RESTORE_NC }

    companion object {
        fun isBudActive(level: Int?, charging: Boolean): Boolean =
            level != null && level > 0 && !charging

        fun activeBudCount(state: BatteryState): Int {
            var count = 0
            if (isBudActive(state.left, state.leftCharging)) count++
            if (isBudActive(state.right, state.rightCharging)) count++
            return count
        }
    }

    private var restoredThisSingleSession: Boolean = false
    private var lastRestoreAtMs: Long = 0L

    @Synchronized
    fun reset() {
        restoredThisSingleSession = false
        lastRestoreAtMs = 0L
    }

    @Synchronized
    fun evaluate(state: BatteryState, nowMs: Long): Decision {
        val count = activeBudCount(state)

        if (count == 0 || count == 2) {
            restoredThisSingleSession = false
            return Decision.NONE
        }

        // count == 1
        if (restoredThisSingleSession) {
            return Decision.NONE
        }

        if (state.listeningMode == ListeningMode.NOISE_CANCELLING) {
            restoredThisSingleSession = true
            return Decision.NONE
        }

        if (state.listeningMode != null &&
            (nowMs - lastRestoreAtMs >= cooldownMs || lastRestoreAtMs == 0L)
        ) {
            restoredThisSingleSession = true
            lastRestoreAtMs = nowMs
            return Decision.RESTORE_NC
        }

        return Decision.NONE
    }
}

/**
 * Android wrapper that persists the single-bud ANC toggle and coordinates
 * listening-mode restoration through [RefreshCoordinator].
 */
object SingleBudAnc {
    private const val PREFS = "automations"
    private const val KEY = "single_bud_anc_on"

    private val guard = SingleBudAncGuard()
    val revision = MutableStateFlow(0)

    fun enabled(context: Context): Boolean =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY, false)

    fun setEnabled(context: Context, on: Boolean) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY, on).apply()
        if (!on) guard.reset()
        revision.update { it + 1 }
    }

    fun reset() = guard.reset()

    fun onRefreshed(
        context: Context,
        state: BatteryState,
        nowMs: Long = System.currentTimeMillis()
    ) {
        val model = EarbudModel.current(context)
        if (!enabled(context) || model.headphones || !model.hasAnc) return

        val decision = guard.evaluate(state, nowMs)

        if (decision == SingleBudAncGuard.Decision.RESTORE_NC) {
            RefreshCoordinator.enqueueSetListeningMode(
                context,
                ListeningMode.NOISE_CANCELLING,
                state.ambientLevel,
                state.focusOnVoice,
                nowMs
            )
            DiagnosticsStore.add(context, "Single-earbud ANC: restored Noise Cancelling")
        }
    }
}
