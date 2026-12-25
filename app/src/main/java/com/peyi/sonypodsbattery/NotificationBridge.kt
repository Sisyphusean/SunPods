package com.peyi.sonypodsbattery

import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import java.security.MessageDigest
import java.util.concurrent.Executors

internal object NotificationBridge {
    const val HELPER_PACKAGE = "com.peyi.sonypodsbattery.notifier"
    const val HELPER_SERVICE = "com.peyi.sonypodsbattery.notifier.NotificationReaderService"
    const val ACTION_POSTED = "com.peyi.sonypodsbattery.action.NOTIFICATION_POSTED"
    const val ACTION_REMOVED = "com.peyi.sonypodsbattery.action.NOTIFICATION_REMOVED"
    const val ACTION_DISCONNECTED = "com.peyi.sonypodsbattery.action.NOTIFICATION_DISCONNECTED"

    private val BRIDGE_URI: Uri = Uri.parse("content://$HELPER_PACKAGE.bridge")
    private val io = Executors.newSingleThreadExecutor()

    fun isHelperInstalled(context: Context): Boolean = runCatching {
        val pm = context.packageManager
        val flags = PackageManager.GET_SIGNING_CERTIFICATES
        val helper = pm.getPackageInfo(HELPER_PACKAGE, flags)
        val self = pm.getPackageInfo(context.packageName, flags)
        val selfKeys = signingDigests(self)
        selfKeys.isNotEmpty() && signingDigests(helper) == selfKeys
    }.getOrDefault(false)

    fun isListenerGranted(context: Context): Boolean {
        if (!isHelperInstalled(context)) return false
        return runCatching {
            context.contentResolver.call(BRIDGE_URI, "status", null, null)
                ?.getBoolean("granted", false) ?: false
        }.onFailure { err ->
            if (err is SecurityException) {
                DiagnosticsStore.add(context, "Notification helper rejected status check: ${err.message}")
            }
        }.getOrDefault(false)
    }

    fun syncConfigAsync(context: Context) {
        val app = context.applicationContext
        io.execute { syncConfig(app) }
    }

    fun syncConfig(context: Context) {
        if (!isHelperInstalled(context)) return
        val enabled = SpokenNotificationStore.enabled(context)
        val allowed = ArrayList(SpokenNotificationStore.allowedPackages(context))
        val extras = Bundle().apply {
            putBoolean("enabled", enabled)
            putStringArrayList("allowedPackages", allowed)
        }
        runCatching {
            context.contentResolver.call(BRIDGE_URI, "sync", null, extras)
        }.onFailure { err ->
            if (err is SecurityException) {
                DiagnosticsStore.add(context, "Notification helper rejected config sync: ${err.message}")
            }
        }
    }

    fun openListenerSettings(context: Context) {
        val helperComponent = ComponentName(HELPER_PACKAGE, HELPER_SERVICE)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val detail = Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
                .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, helperComponent.flattenToString())
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            if (runCatching { context.startActivity(detail) }.isSuccess) return
        }
        val list = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        runCatching { context.startActivity(list) }
    }

    internal fun signingDigests(info: android.content.pm.PackageInfo?): Set<String> =
        info?.signingInfo?.apkContentsSigners.orEmpty().map {
            MessageDigest.getInstance("SHA-256").digest(it.toByteArray())
                .joinToString("") { b -> "%02x".format(b) }
        }.toSet()
}

class NotificationBridgeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val app = context.applicationContext
        when (intent.action) {
            NotificationBridge.ACTION_POSTED -> {
                if (!SpokenNotificationStore.enabled(app)) return
                val extras = intent.extras ?: return
                val snapshot = extrasToSnapshot(extras) ?: return
                val anchor = extras.getLong("connectedAt", 0L)
                    .takeIf { it > 0L } ?: (snapshot.postTime - 1_000L).coerceAtLeast(1L)
                SpokenNotifications.onPosted(app, snapshot, anchor)
            }
            NotificationBridge.ACTION_REMOVED -> {
                if (!SpokenNotificationStore.enabled(app)) return
                SpokenNotifications.onRemoved(intent.getStringExtra("key"))
            }
            NotificationBridge.ACTION_DISCONNECTED -> {
                SpokenNotifications.shutdown()
            }
        }
    }

    private fun extrasToSnapshot(extras: Bundle): NotificationSnapshot? {
        val key = extras.getString("key") ?: return null
        val pkg = extras.getString("packageName") ?: return null
        val senders = extras.getStringArrayList("msgSenders").orEmpty()
        val texts = extras.getStringArrayList("msgTexts").orEmpty()
        val count = minOf(senders.size, texts.size)
        val messages = ArrayList<ChatMessageSnapshot>(count)
        for (i in 0 until count) {
            messages.add(
                ChatMessageSnapshot(
                    sender = senders[i].takeIf { it.isNotEmpty() },
                    text = texts[i].takeIf { it.isNotEmpty() }
                )
            )
        }
        return NotificationSnapshot(
            key = key,
            packageName = pkg,
            appName = extras.getString("appName").orEmpty(),
            postTime = extras.getLong("postTime", 0L),
            flags = extras.getInt("flags", 0),
            category = extras.getString("category"),
            importance = extras.getInt("importance", 0),
            template = extras.getString("template"),
            title = extras.getString("title"),
            text = extras.getString("text"),
            bigText = extras.getString("bigText"),
            conversationTitle = extras.getString("conversationTitle"),
            messagingUser = extras.getString("messagingUser"),
            messages = messages,
            textLines = extras.getStringArrayList("textLines").orEmpty(),
            isMediaOrCallStyle = extras.getBoolean("isMediaOrCallStyle", false)
        )
    }
}
