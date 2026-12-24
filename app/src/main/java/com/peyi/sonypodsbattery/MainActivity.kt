package com.peyi.sonypodsbattery

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private val vm: SunpodsViewModel by viewModels()
    private var hasPermission by mutableStateOf(false)
    private var dynamicColor by mutableStateOf(false)
    private var onboarding by mutableStateOf(false)
    private var showAddDevice by mutableStateOf(false)
    private var addingDeviceModel by mutableStateOf<EarbudModel?>(null)
    private var animateEntrance by mutableStateOf(false)
    private var lightSystemBars = true

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) {
        hasPermission = hasBluetoothPermission()
        if (!onboarding && hasPermission) {
            vm.refreshAll()
            if (Build.VERSION.SDK_INT >= 31 &&
                checkSelfPermission(Manifest.permission.BLUETOOTH_SCAN) == PackageManager.PERMISSION_GRANTED
            ) ServiceLinkManager.sync(this)
        }
        BackgroundAccess.askOnce(this)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        ShizukuWatch.onNotificationTap(this, intent)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        StartupLog.mark("activity onCreate")
        StartupLog.watchMainThread()
        if (ShizukuWatch.onNotificationTap(this, intent)) { super.onCreate(savedInstanceState); return }
        // Splash exit: the mark grows and fades as the page fades through to SunPods.
        // Fast phones are ready before the logo finishes assembling, so wait out the rest of
        // the icon animation before the exit plays.
        installSplashScreen().setOnExitAnimationListener { splash ->
            val left = runCatching {
                splash.iconAnimationStartMillis + splash.iconAnimationDurationMillis - android.os.SystemClock.uptimeMillis()
            }.getOrDefault(0L).coerceIn(0L, 1_000L)
            runCatching {
                splash.iconView.animate().scaleX(1.5f).scaleY(1.5f).alpha(0f).setStartDelay(left + 120)
                    .setDuration(300).setInterpolator(android.view.animation.AccelerateInterpolator()).start()
            }
            splash.view.animate().alpha(0f).setStartDelay(left + 180).setDuration(320)
                .withEndAction {
                    splash.remove()
                    applySystemBarAppearance()
                }.start()
        }
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        SpeakToChatGuard.init(applicationContext)
        hasPermission = hasBluetoothPermission()
        dynamicColor = getSharedPreferences("ui", MODE_PRIVATE).getBoolean("dynamic_color", false)
        EarbudModel.current(this)
        onboarding = !OnboardingStore.done(this)
        animateEntrance = OnboardingStore.heroIntroPending(this)
        setContent {
            SunpodsTheme(dynamicColor = dynamicColor) {
                val view = LocalView.current
                val lightBars = MaterialTheme.colorScheme.isLight
                if (!view.isInEditMode) {
                    SideEffect {
                        lightSystemBars = lightBars
                        applySystemBarAppearance(view)
                    }
                }
                Box(Modifier.fillMaxSize()) {
                    if (!onboarding) {
                        SunpodsApp(
                            vm = vm,
                            hasPermission = hasPermission,
                            onRequestPermission = ::askForPermissions,
                            onShareDiagnostics = ::shareDiagnostics,
                            onOpenBluetoothSettings = { startActivity(Intent(Settings.ACTION_BLUETOOTH_SETTINGS)) },
                            dynamicColor = dynamicColor,
                            onDynamicColorChange = { on ->
                                dynamicColor = on
                                getSharedPreferences("ui", MODE_PRIVATE).edit().putBoolean("dynamic_color", on).commit()
                                // Widgets follow the same colour choice as the app.
                                lifecycleScope.launch { SonyPodsBatteryWidgetUpdater.updateAll(applicationContext) }
                            },
                            animateEntrance = animateEntrance,
                            onEntrancePlayed = {
                                animateEntrance = false
                                OnboardingStore.setHeroIntroPending(this@MainActivity, false)
                            },
                            onRunSetupAgain = {
                                OnboardingStore.setHeroIntroPending(this@MainActivity, false)
                                OnboardingStore.setDone(this@MainActivity, false)
                                if (BuildConfig.TOOLS) SimMode.stopDemo(this@MainActivity)
                                vm.setLive(false)
                                vm.reloadCached()
                                onboarding = true
                            },
                            onAddDevice = { preselected ->
                                addingDeviceModel = preselected
                                showAddDevice = true
                            },
                        )
                    }
                    AnimatedVisibility(
                        visible = onboarding,
                        enter = fadeIn(tween(240, easing = Motion.Arrive)),
                        exit = fadeOut(tween(260, easing = Motion.Leave))
                    ) {
                        Onboarding(vm) {
                            animateEntrance = OnboardingStore.heroIntroPending(this@MainActivity)
                            onboarding = false
                            hasPermission = hasBluetoothPermission()
                            vm.setLive(true)
                            vm.syncDevices()
                            if (hasPermission) vm.refreshAll()
                        }
                    }
                    AnimatedVisibility(
                        visible = showAddDevice && !onboarding,
                        enter = slideInHorizontally(tween(380, easing = Motion.Arrive)) { it } + fadeIn(tween(200)),
                        exit = slideOutHorizontally(tween(320, easing = Motion.Leave)) { it } + fadeOut(tween(180))
                    ) {
                        Onboarding(
                            vm = vm,
                            addingDevice = true,
                            initialModel = addingDeviceModel,
                            onCancel = { showAddDevice = false; addingDeviceModel = null; vm.syncDevices() }
                        ) {
                            animateEntrance = OnboardingStore.heroIntroPending(this@MainActivity)
                            showAddDevice = false
                            addingDeviceModel = null
                            hasPermission = hasBluetoothPermission()
                            vm.setLive(true)
                            vm.syncDevices()
                            if (hasPermission || (BuildConfig.TOOLS && SimMode.active(this@MainActivity))) vm.refreshAll()
                        }
                    }
                }
            }
        }
        StartupLog.mark("setContent done")
        if (BuildConfig.TOOLS) androidx.core.view.OneShotPreDrawListener.add(window.decorView) { StartupLog.mark("first draw") }
        // First run: setup asks for everything with explanations, so don't fire bare prompts.
        if (!onboarding) { if (!hasPermission) askForPermissions() else BackgroundAccess.askOnce(this) }
    }

    override fun onStart() {
        super.onStart()
        if (!onboarding) vm.setLive(true)
    }

    override fun onStop() {
        vm.setLive(false)
        super.onStop()
    }

    override fun onResume() {
        super.onResume()
        StartupLog.mark("resume")
        hasPermission = hasBluetoothPermission()
        vm.reloadCached()
        if (SpokenNotificationStore.enabled(this)) NotificationBridge.syncConfigAsync(this)
        vm.checkUpdates()
        if (!onboarding && hasPermission) {
            vm.refreshIfStale()
            ServiceLinkManager.sync(this)
        }
        StartupLog.mark("resume done")
    }

    private fun applySystemBarAppearance(view: android.view.View = window.decorView) {
        WindowCompat.getInsetsController(window, view).apply {
            isAppearanceLightStatusBars = lightSystemBars
            isAppearanceLightNavigationBars = lightSystemBars
        }
    }

    private fun hasBluetoothPermission() = Build.VERSION.SDK_INT < 31 ||
        checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED

    private fun askForPermissions() {
        val wanted = buildList {
            if (Build.VERSION.SDK_INT >= 31) {
                if (checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
                    add(Manifest.permission.BLUETOOTH_CONNECT)
                }
                if (checkSelfPermission(Manifest.permission.BLUETOOTH_SCAN) != PackageManager.PERMISSION_GRANTED) {
                    add(Manifest.permission.BLUETOOTH_SCAN)
                }
            }
            if (Build.VERSION.SDK_INT >= 33) add(Manifest.permission.POST_NOTIFICATIONS)
        }
        if (wanted.isEmpty()) {
            hasPermission = true
            vm.refreshAll()
        } else {
            permissionLauncher.launch(wanted.toTypedArray())
        }
    }

    private fun shareDiagnostics() {
        startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, "SunPods Diagnostics")
            putExtra(Intent.EXTRA_TEXT, DiagnosticsStore.text(this@MainActivity))
        }, "Share Diagnostics"))
    }
}
