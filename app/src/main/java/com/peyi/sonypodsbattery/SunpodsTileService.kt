package com.peyi.sonypodsbattery

import android.Manifest
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.drawable.Icon
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/** Quick Settings tile: tap to cycle Noise cancelling → Ambient → Off. */
class SunpodsTileService : TileService() {

    override fun onStartListening() {
        super.onStartListening()
        render(widgetSnapshot(this).state)
    }

    override fun onClick() {
        super.onClick()
        if (Build.VERSION.SDK_INT >= 31 &&
            checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
        ) return
        val settings = SettingsStore.load(this)
        val model = EarbudModel.fromName(settings.modelName, includeBeta = true) ?: EarbudModel.current(this)
        if (!model.hasNoiseControl || !settings.has(Feature.NOISE_CONTROL)) {
            render(widgetSnapshot(this).state)
            val launch = Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            if (Build.VERSION.SDK_INT >= 34) {
                startActivityAndCollapse(
                    PendingIntent.getActivity(this, 21, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                )
            } else {
                @Suppress("DEPRECATION")
                startActivityAndCollapse(launch)
            }
            return
        }
        val state = widgetSnapshot(this).state
        val next = if (model.hasAnc) {
            when (state.listeningMode) {
                ListeningMode.NOISE_CANCELLING -> ListeningMode.AMBIENT
                ListeningMode.AMBIENT -> ListeningMode.OFF
                ListeningMode.OFF, null -> ListeningMode.NOISE_CANCELLING
            }
        } else {
            if (state.listeningMode == ListeningMode.AMBIENT) ListeningMode.OFF else ListeningMode.AMBIENT
        }
        render(state.copy(listeningMode = next))
        RefreshCoordinator.enqueueSetListeningMode(
            applicationContext,
            next,
            state.ambientLevel,
            state.focusOnVoice,
            System.currentTimeMillis()
        )
    }

    private fun render(state: BatteryState) {
        val tile = qsTile ?: return
        val settings = SettingsStore.load(this)
        val model = EarbudModel.fromName(settings.modelName, includeBeta = true) ?: EarbudModel.current(this)
        val hasNoise = model.hasNoiseControl && settings.has(Feature.NOISE_CONTROL)
        val mode = if (hasNoise) state.listeningMode else null
        tile.label = when (mode) {
            ListeningMode.NOISE_CANCELLING -> "Noise Cancelling"
            ListeningMode.AMBIENT -> "Ambient Sound"
            ListeningMode.OFF -> "Noise Control Off"
            null -> settings.clipListeningMode?.takeIf { settings.listed(Feature.CLIP_LISTENING_MODE) }?.short ?: "SunPods"
        }
        val levels = model.buds.mapNotNull { part -> part.level(state)?.let { "${part.short} $it%" } }.joinToString("  ")
        tile.subtitle = levels.ifEmpty { if (hasNoise) "Tap to change noise control" else "Open SunPods" }
        tile.state = if (mode == ListeningMode.OFF || mode == null) Tile.STATE_INACTIVE else Tile.STATE_ACTIVE
        tile.icon = Icon.createWithResource(
            this,
            when (mode) {
                ListeningMode.NOISE_CANCELLING -> R.drawable.ic_mode_nc
                ListeningMode.AMBIENT -> R.drawable.ic_mode_ambient
                ListeningMode.OFF -> R.drawable.ic_mode_off
                null -> R.drawable.ic_sunpods_mark
            }
        )
        tile.updateTile()
    }

    companion object {
        fun requestUpdate(context: android.content.Context) {
            try {
                requestListeningState(
                    context,
                    android.content.ComponentName(context, SunpodsTileService::class.java)
                )
            } catch (_: Exception) {
            }
        }
    }
}
