package com.peyi.sonypodsbattery

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The three home screen widgets, smallest first. */
internal enum class WidgetSize(val title: String, val detail: String, val receiver: Class<*>) {
    SMALL("Small", "Battery levels in one line", SunpodsMiniWidgetReceiver::class.java),
    MEDIUM("Medium", "Left, right and case levels", SunpodsMediumWidgetReceiver::class.java),
    LARGE("Large", "Battery levels and noise control buttons", SonyPodsBatteryWidgetReceiver::class.java)
}

internal enum class PinQuirk { NONE, XIAOMI, OPPO_FAMILY, VIVO, HONOR_HUAWEI }

internal object WidgetOem {
    fun detect(manufacturer: String = Build.MANUFACTURER): PinQuirk {
        val m = manufacturer.trim().lowercase()
        return when {
            m.contains("xiaomi") || m.contains("redmi") || m.contains("poco") -> PinQuirk.XIAOMI
            m.contains("oppo") || m.contains("oneplus") || m.contains("realme") -> PinQuirk.OPPO_FAMILY
            m.contains("vivo") || m.contains("iqoo") -> PinQuirk.VIVO
            m.contains("huawei") || m.contains("honor") -> PinQuirk.HONOR_HUAWEI
            else -> PinQuirk.NONE
        }
    }

    fun guidance(quirk: PinQuirk): String? = when (quirk) {
        PinQuirk.XIAOMI -> "Xiaomi phones block app widget shortcuts by default. Allow Home screen shortcuts in permissions, or long press your home screen, tap Widgets, then scroll to Android widgets."
        PinQuirk.OPPO_FAMILY -> "ColorOS and OxygenOS can block direct widget pinning. Allow Home screen shortcuts in permissions, or long press your home screen and add SunPods from Widgets."
        PinQuirk.VIVO -> "Vivo launchers often require adding widgets manually. Long press your home screen, tap Widgets, and select SunPods."
        PinQuirk.HONOR_HUAWEI -> "MagicOS and EMUI may block direct widget pinning. Long press your home screen, tap Widgets, and select SunPods."
        PinQuirk.NONE -> null
    }

    fun openAppPermissions(context: Context, quirk: PinQuirk): Boolean {
        if (quirk == PinQuirk.XIAOMI) {
            val miui = Intent("miui.intent.action.APP_PERM_EDITOR")
                .setClassName("com.miui.securitycenter", "com.miui.permcenter.permissions.PermissionsEditorActivity")
                .putExtra("extra_pkgname", context.packageName)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            if (runCatching { context.startActivity(miui) }.isSuccess) return true
        }
        val details = Intent(
            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.parse("package:${context.packageName}")
        ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return runCatching { context.startActivity(details) }.isSuccess
    }
}

internal object WidgetPins {
    fun supported(context: Context) = AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported

    /** Asks the launcher to add [size]; it shows its own confirmation sheet. */
    fun request(context: Context, size: WidgetSize): Boolean = runCatching {
        AppWidgetManager.getInstance(context).requestPinAppWidget(ComponentName(context, size.receiver), null, null)
    }.getOrDefault(false)
}

/** Pick a widget size and add it straight to the home screen. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun WidgetPickerSheet(onDismiss: () -> Unit, onRequested: (WidgetSize) -> Unit = {}) {
    val context = LocalContext.current
    val supported = remember { WidgetPins.supported(context) }
    val detectedQuirk = remember { WidgetOem.detect() }
    var oemPreview by remember { mutableStateOf("Auto") }
    val quirk = if (!BuildConfig.TOOLS) detectedQuirk else when (oemPreview) {
        "Xiaomi" -> PinQuirk.XIAOMI
        "OPPO" -> PinQuirk.OPPO_FAMILY
        "Vivo" -> PinQuirk.VIVO
        "Honor" -> PinQuirk.HONOR_HUAWEI
        else -> detectedQuirk
    }
    val devices = remember { SavedDevices.all(context) }
    var selectedDeviceId by remember { mutableStateOf<String?>(null) }
    var asked by remember { mutableStateOf<WidgetSize?>(null) }
    var pinFailed by remember { mutableStateOf(false) }
    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp).padding(bottom = 24.dp).navigationBarsPadding()) {
            Text("Add a Widget", style = MaterialTheme.typography.titleLarge)
            Spacer(Modifier.height(4.dp))
            Text(
                if (supported) "Choose a size, then confirm on your home screen."
                else "Your home screen doesn't let apps add widgets. Touch and hold an empty spot, tap Widgets, then find SunPods.",
                style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            if (BuildConfig.TOOLS && supported) {
                Spacer(Modifier.height(10.dp))
                androidx.compose.foundation.lazy.LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    val labels = listOf("Auto", "Xiaomi", "OPPO", "Vivo", "Honor")
                    items(labels.size, key = { labels[it] }) { i ->
                        val label = labels[i]
                        androidx.compose.material3.FilterChip(
                            selected = oemPreview == label,
                            onClick = { oemPreview = label },
                            label = { Text(label) }
                        )
                    }
                }
            }
            val oemHint = if (supported) WidgetOem.guidance(quirk) else null
            if (oemHint != null) {
                Spacer(Modifier.height(12.dp))
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerHigh,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(Modifier.padding(horizontal = 14.dp, vertical = 12.dp)) {
                        Text(oemHint, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Spacer(Modifier.height(4.dp))
                        TextButton(onClick = { WidgetOem.openAppPermissions(context, quirk) }) {
                            Text(if (quirk == PinQuirk.XIAOMI || quirk == PinQuirk.OPPO_FAMILY) "Open permissions" else "App info")
                        }
                    }
                }
            }
            if (pinFailed) {
                Spacer(Modifier.height(8.dp))
                Text(
                    "Couldn't pin directly. Long press an empty spot on your home screen, tap Widgets, then find SunPods.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.error
                )
            }
            if (devices.size >= 2 && supported) {
                Spacer(Modifier.height(12.dp))
                androidx.compose.foundation.lazy.LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    item {
                        androidx.compose.material3.FilterChip(
                            selected = selectedDeviceId == null,
                            onClick = { selectedDeviceId = null },
                            label = { Text("Active device") }
                        )
                    }
                    items(devices.size, key = { devices[it].id }) { i ->
                        val d = devices[i]
                        androidx.compose.material3.FilterChip(
                            selected = selectedDeviceId == d.id,
                            onClick = { selectedDeviceId = d.id },
                            label = { Text(d.label) }
                        )
                    }
                }
            }
            Spacer(Modifier.height(16.dp))
            WidgetSize.entries.forEach { size ->
                Row(Modifier.fillMaxWidth().padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.width(96.dp), contentAlignment = Alignment.Center) { MiniPreview(size) }
                    Spacer(Modifier.width(16.dp))
                    Column(Modifier.weight(1f)) {
                        Text(size.title, style = MaterialTheme.typography.titleSmall)
                        Text(size.detail, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        androidx.compose.animation.AnimatedVisibility(asked == size, enter = revealIn(), exit = revealOut()) {
                            Text("Check your home screen", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                        }
                    }
                    if (supported) {
                        Spacer(Modifier.width(12.dp))
                        FilledTonalButton(onClick = {
                            WidgetDevicePrefs.setPendingPin(context, selectedDeviceId)
                            if (WidgetPins.request(context, size)) {
                                asked = size
                                pinFailed = false
                                onRequested(size)
                            } else {
                                pinFailed = true
                            }
                        }) { Text("Add") }
                    }
                }
            }
        }
    }
}

/** A tiny drawing of each widget's shape, to tell the sizes apart at a glance. */
@Composable
private fun MiniPreview(size: WidgetSize) {
    val c = MaterialTheme.colorScheme
    val (w, h) = when (size) { WidgetSize.SMALL -> 64.dp to 32.dp; WidgetSize.MEDIUM -> 84.dp to 56.dp; WidgetSize.LARGE -> 96.dp to 56.dp }
    Column(
        Modifier.size(w, h).clip(RoundedCornerShape(10.dp)).background(c.surfaceContainerHighest).padding(5.dp).clearAndSetSemantics { },
        verticalArrangement = Arrangement.spacedBy(3.dp)
    ) {
        if (size == WidgetSize.SMALL) {
            Text("80  78  64", fontSize = 9.sp, color = c.onSurface, modifier = Modifier.padding(top = 4.dp, start = 2.dp))
            return@Column
        }
        Row(Modifier.fillMaxWidth().weight(1f), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
            repeat(3) { Box(Modifier.weight(1f).fillMaxHeight().clip(RoundedCornerShape(5.dp)).background(c.surface)) }
        }
        if (size == WidgetSize.LARGE) {
            Row(Modifier.fillMaxWidth().height(10.dp), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                Box(Modifier.weight(1f).height(10.dp).clip(RoundedCornerShape(5.dp)).background(c.primary))
                Box(Modifier.weight(1f).height(10.dp).clip(RoundedCornerShape(5.dp)).background(c.surface))
                Box(Modifier.weight(1f).height(10.dp).clip(RoundedCornerShape(5.dp)).background(c.surface))
            }
        }
    }
}
