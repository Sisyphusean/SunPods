package com.peyi.sonypodsbattery

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.RecordVoiceOver
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val INITIAL_APP_LIMIT = 20

private data class LaunchableApp(
    val packageName: String,
    val label: String
)

@Composable
internal fun SpokenNotificationsPage() {
    val context = LocalContext.current
    val buzz = rememberBuzz()
    val revision by SpokenNotificationStore.revision.collectAsState()
    var resumeTick by remember { mutableIntStateOf(0) }
    val lifecycle = LocalLifecycleOwner.current.lifecycle

    DisposableEffect(lifecycle) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) resumeTick++
        }
        lifecycle.addObserver(observer)
        onDispose { lifecycle.removeObserver(observer) }
    }

    val enabled = remember(revision) { SpokenNotificationStore.enabled(context) }
    val mode = remember(revision) { SpokenNotificationStore.mode(context) }
    val allowedPackages = remember(revision) { SpokenNotificationStore.allowedPackages(context) }
    val listenerGranted = remember(revision, resumeTick) {
        SpokenNotificationStore.isListenerGranted(context)
    }

    var pickingMode by remember { mutableStateOf(false) }
    var query by rememberSaveable { mutableStateOf("") }
    var showAllApps by rememberSaveable { mutableStateOf(false) }
    var apps by remember { mutableStateOf<List<LaunchableApp>?>(null) }

    LaunchedEffect(enabled) {
        if (enabled && apps == null) {
            val initialAllowed = SpokenNotificationStore.allowedPackages(context)
            apps = withContext(Dispatchers.IO) {
                loadLaunchableApps(context, initialAllowed)
            }
        }
    }

    Column {
        SunCard {
            ToggleRow(Icons.Rounded.NotificationsActive, "Spoken Notifications", "", enabled) { on ->
                SpokenNotificationStore.setEnabled(context, on)
            }
            AnimatedVisibility(enabled && !listenerGranted, enter = revealIn(), exit = revealOut()) {
                Column {
                    RowDivider()
                    NavRow(
                        icon = Icons.Rounded.VerifiedUser,
                        title = "Allow Notification Access",
                        value = "Required",
                        note = "Turn on in Android Settings"
                    ) {
                        buzz(Buzz.TICK)
                        openNotificationListenerSettings(context)
                    }
                }
            }
        }
        Footer("Reads alerts aloud on your Sony ${EarbudModel.active.noun}. Everything stays on this phone.")
    }

    AnimatedVisibility(enabled, enter = revealIn(), exit = revealOut()) {
        Column {
            SectionHeader("Readout")
            SunCard {
                NavRow(Icons.Rounded.RecordVoiceOver, "Read Out", mode.label) {
                    pickingMode = true
                }
                RowDivider()
                SettingRow(
                    icon = Icons.Rounded.PlayArrow,
                    title = "Test Readout",
                    modifier = Modifier.clickable {
                        buzz(Buzz.TICK)
                        SpokenNotifications.speakTest(context)
                    }
                )
            }
            Footer("Skips calls, Do Not Disturb, Quiet Hours and TalkBack.")
        }
    }

    AnimatedVisibility(enabled, enter = revealIn(), exit = revealOut()) {
        val focusManager = LocalFocusManager.current
        val trimmed = query.trim()
        val filtered = remember(apps, trimmed) {
            val list = apps ?: return@remember emptyList()
            if (trimmed.isEmpty()) list
            else list.filter { it.label.contains(trimmed, ignoreCase = true) }
        }
        val visibleApps = remember(filtered, trimmed, showAllApps) {
            if (trimmed.isNotEmpty() || showAllApps || filtered.size <= INITIAL_APP_LIMIT) filtered
            else filtered.take(INITIAL_APP_LIMIT)
        }
        val surface = cardColor
        Column {
            SectionHeader("Apps")
            TextField(
                value = query,
                onValueChange = { query = it },
                modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp),
                singleLine = true,
                shape = CircleShape,
                placeholder = { Text("Search apps") },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                trailingIcon = if (query.isNotEmpty()) ({
                    IconButton(onClick = { query = "" }) {
                        Icon(Icons.Rounded.Close, contentDescription = "Clear search")
                    }
                }) else null,
                colors = TextFieldDefaults.colors(
                    focusedContainerColor = surface,
                    unfocusedContainerColor = surface,
                    disabledContainerColor = surface,
                    focusedIndicatorColor = Color.Transparent,
                    unfocusedIndicatorColor = Color.Transparent,
                    disabledIndicatorColor = Color.Transparent
                ),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                keyboardActions = KeyboardActions(onSearch = { focusManager.clearFocus() })
            )
            Spacer(Modifier.height(12.dp))
            SunCard {
                when {
                    apps == null -> SettingRow(null, "Loading apps...", enabled = false)
                    filtered.isEmpty() -> SettingRow(null, "No matching apps", enabled = false)
                    else -> {
                        visibleApps.forEachIndexed { index, app ->
                            key(app.packageName) {
                                if (index > 0) RowDivider(inset = 16.dp)
                                val checked = app.packageName in allowedPackages
                                SettingRow(
                                    icon = null,
                                    title = app.label,
                                    modifier = Modifier.toggleable(
                                        value = checked,
                                        role = Role.Switch
                                    ) { next ->
                                        buzz(if (next) Buzz.ON else Buzz.OFF)
                                        SpokenNotificationStore.setPackageAllowed(context, app.packageName, next)
                                    }
                                ) {
                                    Switch(checked = checked, onCheckedChange = null)
                                }
                            }
                        }
                        if (visibleApps.size < filtered.size) {
                            RowDivider(inset = 16.dp)
                            SettingRow(
                                icon = null,
                                title = "Show all (${filtered.size})",
                                modifier = Modifier.clickable {
                                    buzz(Buzz.TICK)
                                    showAllApps = true
                                }
                            ) {
                                Text(
                                    "${filtered.size - visibleApps.size} more",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            }
            Footer("Pick the apps you want read aloud.")
        }
    }

    if (pickingMode) {
        ChoiceSheet(
            title = "Read Out",
            options = ReadoutMode.entries.toList(),
            selected = mode,
            label = { it.label },
            detail = {
                when (it) {
                    ReadoutMode.SENDER_ONLY -> "Says only the app and who sent it."
                    ReadoutMode.FULL_MESSAGE -> "Reads the app, sender, and message."
                }
            },
            onDismiss = { pickingMode = false }
        ) { picked ->
            SpokenNotificationStore.setMode(context, picked)
        }
    }
}

private fun openNotificationListenerSettings(context: Context) {
    val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    runCatching { context.startActivity(intent) }
}

private fun loadLaunchableApps(context: Context, initialAllowed: Set<String>): List<LaunchableApp> {
    val pm = context.packageManager
    val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        pm.queryIntentActivities(intent, PackageManager.ResolveInfoFlags.of(0L))
    } else {
        @Suppress("DEPRECATION")
        pm.queryIntentActivities(intent, 0)
    }
    val byPackage = LinkedHashMap<String, LaunchableApp>()
    for (ri in resolved) {
        val pkg = ri.activityInfo?.packageName ?: continue
        if (pkg == context.packageName || byPackage.containsKey(pkg)) continue
        val label = ri.loadLabel(pm)?.toString()?.trim().orEmpty().ifEmpty { pkg }
        byPackage[pkg] = LaunchableApp(pkg, label)
    }
    return byPackage.values.sortedWith(
        compareByDescending<LaunchableApp> { it.packageName in initialAllowed }
            .thenBy { it.label.lowercase() }
    )
}
