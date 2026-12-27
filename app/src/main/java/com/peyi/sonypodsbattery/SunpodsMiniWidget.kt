package com.peyi.sonypodsbattery

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.currentState
import androidx.datastore.preferences.core.Preferences
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.color.DynamicThemeColorProviders
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle

/** Compact 2x1 battery widget. Tap the levels to refresh, tap the header to open SunPods. */
class SunpodsMiniWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val pinnedId = WidgetDevicePrefs.claimOrGet(context, id)
        val pinnedLabel = if (pinnedId != null && SavedDevices.hasMultiple(context)) SavedDevices.byId(context, pinnedId)?.label else null
        provideContent {
            currentState<Preferences>()[REDRAW_AT] // recompose when SonyPodsBatteryWidgetUpdater bumps it
            SunpodsGlanceTheme(context) { palette ->
                MiniContent(context, widgetSnapshot(context, pinnedId), palette, pinnedLabel, pinnedId)
            }
        }
    }
}

class SunpodsMiniWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = SunpodsMiniWidget()
}

@Composable
private fun MiniContent(context: Context, snapshot: WidgetSnapshot, palette: WidgetPalette, deviceLabel: String? = null, pinnedId: String? = null) {
    val colors = GlanceTheme.colors
    val state = snapshot.state
    val last = snapshot.last
    val settings = SettingsStore.load(context, pinnedId)
    val hasNoise = snapshot.model.hasNoiseControl && settings.has(Feature.NOISE_CONTROL)
    val shownMode = if (hasNoise) state.listeningMode else null
    Column(
        modifier = GlanceModifier
            .fillMaxSize()
            .background(palette.page)
            .cornerRadius(24.dp)
            .padding(horizontal = 14.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(
            modifier = GlanceModifier.fillMaxWidth().clickable(actionStartActivity<MainActivity>()),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Image(
                provider = ImageProvider(R.drawable.ic_sunpods_mark),
                contentDescription = "Open SunPods",
                colorFilter = ColorFilter.tint(colors.primary),
                modifier = GlanceModifier.size(16.dp)
            )
            Text(
                text = if (!snapshot.connected) (deviceLabel?.let { "$it · Away" } ?: "Not Connected") else when (shownMode) {
                    ListeningMode.NOISE_CANCELLING -> "Noise Cancelling"
                    ListeningMode.AMBIENT -> "Ambient Sound ${state.ambientLevel}"
                    ListeningMode.OFF -> "Noise Control Off"
                    null -> settings.clipListeningMode?.takeIf { settings.listed(Feature.CLIP_LISTENING_MODE) }?.short ?: deviceLabel ?: "SunPods"
                },
                style = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.Medium, color = colors.onSurfaceVariant),
                maxLines = 1,
                modifier = GlanceModifier.padding(start = 6.dp)
            )
        }
        Spacer(GlanceModifier.height(6.dp))
        Row(
            modifier = GlanceModifier.fillMaxWidth().clickable(actionRunCallback<RefreshWidgetAction>()),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // Away: last known levels, greyed, so it never looks live.
            snapshot.model.batteries.forEachIndexed { i, part ->
                if (i > 0) Spacer(GlanceModifier.width(10.dp))
                if (snapshot.connected) MiniLevel(part, part.level(state), part.charging(state), palette, GlanceModifier.defaultWeight())
                else MiniLevel(part, last?.let(part::level), false, palette, GlanceModifier.defaultWeight(), stale = true)
            }
        }
    }
}

@Composable
private fun MiniLevel(part: BatteryPart, rawLevel: Int?, charging: Boolean, palette: WidgetPalette, modifier: GlanceModifier, stale: Boolean = false) {
    val label = part.short
    val colors = GlanceTheme.colors
    val level = rawLevel?.takeIf { it in 1..100 }
    val low = !stale && level != null && level <= 20
    Column(modifier = modifier) {
        Row(verticalAlignment = Alignment.Bottom) {
            Text(
                text = level?.toString() ?: part.missing,
                style = TextStyle(fontSize = if (level == null) 12.sp else 18.sp, fontWeight = FontWeight.Medium, color = if (low) colors.error else if (stale) colors.onSurfaceVariant else colors.onSurface),
                maxLines = 1
            )
            Text(
                text = if (charging) " $label ⚡" else " $label",
                style = TextStyle(fontSize = 11.sp, color = colors.onSurfaceVariant),
                maxLines = 1
            )
        }
        Spacer(GlanceModifier.height(4.dp))
        LinearProgressIndicator(
            progress = (level ?: 0) / 100f,
            modifier = GlanceModifier.fillMaxWidth().height(4.dp),
            color = if (low) colors.error else if (stale) colors.outline else colors.primary,
            backgroundColor = palette.track
        )
    }
}
