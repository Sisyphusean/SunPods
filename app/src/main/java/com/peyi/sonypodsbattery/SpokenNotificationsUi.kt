package com.peyi.sonypodsbattery

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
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
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.roundToInt

private const val INITIAL_APP_LIMIT = 20

internal data class LaunchableApp(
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
    var helperState by remember { mutableStateOf<SelfUpdate.State>(SelfUpdate.State.Idle) }
    var pickingMode by remember { mutableStateOf(false) }
    var query by rememberSaveable { mutableStateOf("") }
    var showAllApps by rememberSaveable { mutableStateOf(false) }
    var apps by remember { mutableStateOf<List<LaunchableApp>?>(null) }

    LaunchedEffect(enabled, resumeTick, helperInstalled) {
        if (helperInstalled) {
            helperState = SelfUpdate.State.Idle
            if (enabled) withContext(Dispatchers.IO) { NotificationBridge.syncConfig(context) }
        } else if (helperState == SelfUpdate.State.NeedsPermission && SelfUpdate.canInstall(context)) {
            helperState = SelfUpdate.State.Idle
        } else if (helperState == SelfUpdate.State.Installing) {
            helperState = SelfUpdate.State.Idle
        }
        if (enabled && apps == null) {
            apps = withContext(Dispatchers.IO) {
                loadLaunchableApps(context, allowedPackages)
            }
        }
    }

    fun downloadHelper() {
        if (helperState is SelfUpdate.State.Downloading || helperState == SelfUpdate.State.Installing) return
        buzz(Buzz.TICK)
        if (!SelfUpdate.canInstall(context)) {
            helperState = SelfUpdate.State.NeedsPermission
            SelfUpdate.openInstallPermission(context)
            return
        }
        scope.launch {
            helperState = SelfUpdate.State.Downloading(null)
            val url = Updates.helperApkUrl(context) ?: Updates.latest()?.helperApk
            if (url == null) {
                helperState = SelfUpdate.State.Failed("Helper APK isn't on the latest release yet. Tap View on GitHub.")
                return@launch
            }
            val file = runCatching {
                SelfUpdate.download(context, url, "SunPods-Notifications.apk") { fraction ->
                    helperState = SelfUpdate.State.Downloading(fraction)
                }
            }.getOrNull()
            if (file == null) {
                helperState = SelfUpdate.State.Failed("Couldn't download helper. Check your connection and try again.")
                return@launch
            }
            if (!SelfUpdate.isGenuineHelper(context, file)) {
                file.delete()
                helperState = SelfUpdate.State.Failed("That download didn't match this app's signing key.")
                return@launch
            }
            helperState = SelfUpdate.State.Installing
            runCatching { SelfUpdate.installHelper(context, file) }
                .onFailure { helperState = SelfUpdate.State.Failed("Couldn't start install. Try again.") }
        }
    }

    Column {
        SunCard {
            ToggleRow(Icons.Rounded.NotificationsActive, "Spoken Notifications", "", enabled) { on ->
                SpokenNotificationStore.setEnabled(context, on)
            }
        }
        Footer("Reads alerts aloud on your Sony ${EarbudModel.active.noun}. Everything stays on this phone.")
    }

    AnimatedVisibility(!helperInstalled, enter = revealIn(), exit = revealOut()) {
        HelperInstallCard(
            enabled = enabled,
            state = helperState,
            onDownload = ::downloadHelper,
            onOpenGitHub = {
                buzz(Buzz.TICK)
                Updates.open(context, Updates.RELEASES_PAGE)
            }
        )
    }

    AnimatedVisibility(helperInstalled && !listenerGranted, enter = revealIn(), exit = revealOut()) {
        ListenerAccessCard(enabled = enabled) {
            buzz(Buzz.TICK)
            NotificationBridge.openListenerSettings(context)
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

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun HelperInstallCard(
    enabled: Boolean,
    state: SelfUpdate.State,
    onDownload: () -> Unit,
    onOpenGitHub: () -> Unit
) {
    val colors = MaterialTheme.colorScheme
    val working = state is SelfUpdate.State.Downloading || state == SelfUpdate.State.Installing
    Column {
        SectionHeader("Helper App")
        SunCard {
            Column(
                Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    RowIcon(Icons.Rounded.Download)
                    Spacer(Modifier.width(16.dp))
                    Text(
                        "Download Helper App",
                        style = MaterialTheme.typography.titleMedium,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                Text(
                    "Reading alerts aloud uses a separate tiny helper app so the main app stays clear of Play Protect warnings.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = colors.onSurfaceVariant
                )
                val problem = when (state) {
                    is SelfUpdate.State.Failed -> state.message
                    SelfUpdate.State.NeedsPermission -> "Allow SunPods to install apps, then tap Download."
                    else -> null
                }
                if (problem != null) {
                    Text(
                        problem,
                        style = MaterialTheme.typography.bodySmall,
                        color = if (state is SelfUpdate.State.Failed) colors.error else colors.onSurfaceVariant
                    )
                }
                AnimatedContent(
                    targetState = working,
                    transitionSpec = { fadeThrough() },
                    label = "helperActions"
                ) { busy ->
                    if (busy) {
                        val fraction = (state as? SelfUpdate.State.Downloading)?.fraction
                        Column(Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
                            if (fraction != null) {
                                val shown by animateFloatAsState(fraction, tween(300), label = "helperProgress")
                                LinearProgressIndicator(
                                    progress = { shown },
                                    modifier = Modifier.fillMaxWidth().height(6.dp).clip(CircleShape),
                                    trackColor = colors.surfaceContainerHighest
                                )
                            } else {
                                LinearProgressIndicator(
                                    modifier = Modifier.fillMaxWidth().height(6.dp).clip(CircleShape),
                                    trackColor = colors.surfaceContainerHighest
                                )
                            }
                            Spacer(Modifier.height(8.dp))
                            Text(
                                when (state) {
                                    is SelfUpdate.State.Downloading -> state.fraction?.let { "Downloading · ${(it * 100).roundToInt()}%" } ?: "Downloading"
                                    else -> "Installing"
                                },
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.onSurfaceVariant
                            )
                        }
                    } else {
                        FlowRow(
                            modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Button(
                                onClick = onDownload,
                                modifier = Modifier.heightIn(min = 48.dp)
                            ) {
                                Text(
                                    if (state is SelfUpdate.State.Failed) "Try Again" else "Download",
                                    maxLines = 1,
                                    softWrap = false
                                )
                            }
                            TextButton(
                                onClick = onOpenGitHub,
                                modifier = Modifier.heightIn(min = 48.dp)
                            ) {
                                Text("View on GitHub", maxLines = 1, softWrap = false)
                            }
                        }
                    }
                }
            }
        }
        Footer(
            if (enabled) "Needed before Spoken Notifications can read alerts."
            else "Skip this if you don't use Spoken Notifications."
        )
    }
}

@Composable
private fun ListenerAccessCard(enabled: Boolean, onOpenSettings: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Column {
        SectionHeader("Permission")
        SunCard {
            Column(
                Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    RowIcon(Icons.Rounded.VerifiedUser)
                    Spacer(Modifier.width(16.dp))
                    Text(
                        "Notification Access",
                        style = MaterialTheme.typography.titleMedium,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                Text(
                    "Turn on SunPods Notifications in Android Settings so it can read selected alerts aloud.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = colors.onSurfaceVariant
                )
                Row(modifier = Modifier.padding(top = 4.dp)) {
                    Button(
                        onClick = onOpenSettings,
                        modifier = Modifier.heightIn(min = 48.dp)
                    ) {
                        Text("Open Settings", maxLines = 1, softWrap = false)
                    }
                }
            }
        }
        Footer(
            if (enabled) "Return here once it's on to pick apps."
            else "Return here and turn on Spoken Notifications above to pick apps."
        )
    }
}

@Composable
private fun AppToggleRow(app: LaunchableApp, checked: Boolean, context: Context) {
    ToggleRow(null, app.label, "", checked) { next ->
        SpokenNotificationStore.setPackageAllowed(context, app.packageName, next)
    }
}

internal fun loadLaunchableApps(context: Context, initialAllowed: Set<String> = emptySet()): List<LaunchableApp> {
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
