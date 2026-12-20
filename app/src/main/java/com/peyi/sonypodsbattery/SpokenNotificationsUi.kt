package com.peyi.sonypodsbattery

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.RecordVoiceOver
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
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
    val resumeTick = rememberResumeTick()

    val enabled = remember(revision) { SpokenNotificationStore.enabled(context) }
    val mode = remember(revision) { SpokenNotificationStore.mode(context) }
    val allowedPackages = remember(revision) { SpokenNotificationStore.allowedPackages(context) }
    val helperInstalled = remember(resumeTick) { NotificationBridge.isHelperInstalled(context) }
    val listenerGranted = remember(resumeTick, helperInstalled) {
        helperInstalled && SpokenNotificationStore.isListenerGranted(context)
    }

    val scope = rememberCoroutineScope()
    var helperBusy by remember { mutableStateOf(false) }
    var helperError by remember { mutableStateOf<String?>(null) }
    var pickingMode by remember { mutableStateOf(false) }
    var query by rememberSaveable { mutableStateOf("") }
    var showAllApps by rememberSaveable { mutableStateOf(false) }
    var apps by remember { mutableStateOf<List<LaunchableApp>?>(null) }

    LaunchedEffect(enabled, resumeTick, helperInstalled) {
        if (helperInstalled && enabled) {
            withContext(Dispatchers.IO) { NotificationBridge.syncConfig(context) }
        }
        if (enabled && apps == null) {
            apps = withContext(Dispatchers.IO) {
                loadLaunchableApps(context, allowedPackages)
            }
        }
    }

    Column {
        SunCard {
            ToggleRow(Icons.Rounded.NotificationsActive, "Spoken Notifications", "", enabled) { on ->
                SpokenNotificationStore.setEnabled(context, on)
            }
            AnimatedVisibility(enabled && !helperInstalled, enter = revealIn(), exit = revealOut()) {
                Column {
                    RowDivider()
                    NavRow(
                        icon = Icons.Rounded.Download,
                        title = if (helperBusy) "Downloading Helper..." else "Install Helper App",
                        value = "Required",
                        note = helperError ?: "Adds the optional SunPods Notifications helper"
                    ) {
                        if (helperBusy) return@NavRow
                        buzz(Buzz.TICK)
                        helperError = null
                        if (!SelfUpdate.canInstall(context)) {
                            SelfUpdate.openInstallPermission(context)
                            return@NavRow
                        }
                        scope.launch {
                            val url = Updates.helperApkUrl(context)
                                ?: Updates.latest()?.helperApk
                            if (url == null) {
                                Updates.open(context, Updates.RELEASES_PAGE)
                                return@launch
                            }
                            helperBusy = true
                            val file = runCatching {
                                SelfUpdate.download(context, url, "SunPods-Notifications.apk") {}
                            }.getOrNull()
                            helperBusy = false
                            if (file == null) {
                                helperError = "Couldn't download helper. Tap to retry."
                                return@launch
                            }
                            if (!SelfUpdate.isGenuineHelper(context, file)) {
                                file.delete()
                                helperError = "Helper download didn't match this app's key."
                                return@launch
                            }
                            runCatching { SelfUpdate.installHelper(context, file) }
                                .onFailure { helperError = "Couldn't start install. Try again." }
                        }
                    }
                }
            }
            AnimatedVisibility(enabled && helperInstalled && !listenerGranted, enter = revealIn(), exit = revealOut()) {
                Column {
                    RowDivider()
                    NavRow(
                        icon = Icons.Rounded.VerifiedUser,
                        title = "Allow Notification Access",
                        value = "Required",
                        note = "Turn on SunPods Notifications in Settings"
                    ) {
                        buzz(Buzz.TICK)
                        NotificationBridge.openListenerSettings(context)
                    }
                }
            }
        }
        Footer("Reads alerts aloud via the optional SunPods Notifications helper. Everything stays on this phone.")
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
        Column(verticalArrangement = Arrangement.spacedBy(GroupGap)) {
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
                        focusedContainerColor = cardColor,
                        unfocusedContainerColor = cardColor,
                        focusedIndicatorColor = Color.Transparent,
                        unfocusedIndicatorColor = Color.Transparent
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
                                    AppToggleRow(app, app.packageName in allowedPackages, context)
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
    }

    if (pickingMode) {
        ChoiceSheet(
            title = "Read Out",
            options = ReadoutMode.entries,
            selected = mode,
            label = { it.label },
            detail = {
                when (it) {
                    ReadoutMode.SENDER_ONLY -> "Says only the app and who sent it."
                    ReadoutMode.FULL_MESSAGE -> "Reads the app, sender and message."
                }
            },
            onDismiss = { pickingMode = false }
        ) { picked ->
            SpokenNotificationStore.setMode(context, picked)
        }
    }
}

@Composable
private fun AppToggleRow(app: LaunchableApp, checked: Boolean, context: Context) {
    ToggleRow(null, app.label, "", checked) { next ->
        SpokenNotificationStore.setPackageAllowed(context, app.packageName, next)
    }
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
