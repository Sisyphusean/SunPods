package com.peyi.sonypodsbattery.notifier

import android.content.ComponentName
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.net.Uri
import android.os.Bundle
import android.provider.Settings

internal data class HostConfig(
    val enabled: Boolean,
    val allowedPackages: Set<String>
)

internal object BridgeContract {
    const val PERMISSION = "com.peyi.sonypodsbattery.permission.NOTIFICATION_BRIDGE"
    const val RECEIVER_CLASS = "com.peyi.sonypodsbattery.NotificationBridgeReceiver"
    const val ACTION_POSTED = "com.peyi.sonypodsbattery.action.NOTIFICATION_POSTED"
    const val ACTION_REMOVED = "com.peyi.sonypodsbattery.action.NOTIFICATION_REMOVED"
    const val ACTION_DISCONNECTED = "com.peyi.sonypodsbattery.action.NOTIFICATION_DISCONNECTED"
    const val METHOD_STATUS = "status"
    const val METHOD_SYNC = "sync"

    val ALLOWED_HOSTS = setOf(
        "com.peyi.sonypodsbattery",
        "com.peyi.sonypodsbattery.beta",
        "com.peyi.sonypodsbattery.debug",
        "com.peyi.sonypodsbattery.bench"
    )
}

internal object BridgeHosts {
    private const val PREFS = "bridge_hosts"
    private const val KEY_HOSTS = "hosts"

    private val lock = Any()
    @Volatile private var loaded = false
    @Volatile private var cached: Map<String, HostConfig> = emptyMap()

    fun all(context: Context): Map<String, HostConfig> {
        ensureLoaded(context)
        return cached
    }

    fun update(context: Context, hostPkg: String, enabled: Boolean, allowedPackages: Set<String>) {
        ensureLoaded(context)
        synchronized(lock) {
            val next = cached.toMutableMap()
            next[hostPkg] = HostConfig(enabled = enabled, allowedPackages = allowedPackages.toSet())
            cached = next.toMap()
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            prefs.edit()
                .putStringSet(KEY_HOSTS, cached.keys)
                .putBoolean("${hostPkg}_on", enabled)
                .putStringSet("${hostPkg}_pkgs", allowedPackages.toSet())
                .apply()
        }
    }

    fun isListenerGranted(context: Context): Boolean {
        val flat = Settings.Secure.getString(
            context.contentResolver,
            "enabled_notification_listeners"
        ).orEmpty()
        if (flat.isBlank()) return false
        return flat.split(':').any { token ->
            val cn = ComponentName.unflattenFromString(token.trim())
            cn?.packageName == context.packageName &&
                cn.className == NotificationReaderService::class.java.name
        }
    }

    private fun ensureLoaded(context: Context) {
        if (loaded) return
        synchronized(lock) {
            if (loaded) return
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val hosts = prefs.getStringSet(KEY_HOSTS, emptySet()).orEmpty()
            val map = LinkedHashMap<String, HostConfig>()
            for (host in hosts) {
                if (host !in BridgeContract.ALLOWED_HOSTS) continue
                val enabled = prefs.getBoolean("${host}_on", false)
                val pkgs = prefs.getStringSet("${host}_pkgs", emptySet())?.toSet().orEmpty()
                map[host] = HostConfig(enabled, pkgs)
            }
            cached = map.toMap()
            loaded = true
        }
    }
}

class NotificationBridgeProvider : ContentProvider() {
    override fun onCreate(): Boolean = true

    override fun call(method: String, arg: String?, extras: Bundle?): Bundle {
        val ctx = context ?: return Bundle.EMPTY
        val caller = callingPackage
        if (caller == null || caller !in BridgeContract.ALLOWED_HOSTS) {
            throw SecurityException("Caller not allowed: $caller")
        }
        return when (method) {
            BridgeContract.METHOD_STATUS -> statusBundle(ctx)
            BridgeContract.METHOD_SYNC -> {
                val enabled = extras?.getBoolean("enabled", false) ?: false
                val pkgs = extras?.getStringArrayList("allowedPackages")?.toSet().orEmpty()
                BridgeHosts.update(ctx, caller, enabled, pkgs)
                statusBundle(ctx).apply { putBoolean("ok", true) }
            }
            else -> Bundle.EMPTY
        }
    }

    private fun statusBundle(ctx: Context): Bundle {
        val versionCode = runCatching {
            ctx.packageManager.getPackageInfo(ctx.packageName, 0).longVersionCode
        }.getOrDefault(0L)
        return Bundle().apply {
            putBoolean("granted", BridgeHosts.isListenerGranted(ctx))
            putLong("versionCode", versionCode)
        }
    }

    override fun query(uri: Uri, projection: Array<out String>?, selection: String?, selectionArgs: Array<out String>?, sortOrder: String?): Cursor? = null
    override fun getType(uri: Uri): String? = null
    override fun insert(uri: Uri, values: ContentValues?): Uri? = null
    override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int = 0
    override fun update(uri: Uri, values: ContentValues?, selection: String?, selectionArgs: Array<out String>?): Int = 0
}
