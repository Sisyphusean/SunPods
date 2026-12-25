package com.peyi.sonypodsbattery

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.TimeUnit

/**
 * New versions on GitHub. Every 24 hours in the background, on every app launch, and on foreground
 * resume (throttled to 10 minutes with ETag validation), SunPods checks GitHub for the latest
 * release and notifies once per newer version.
 *
 * This is SunPods' only use of the internet. The request carries nothing about the user or their
 * device, and it can be turned off in Settings.
 */
internal object Updates {
    const val REPO = "Sisyphusean/SunPods"
    const val RELEASES_PAGE = "https://github.com/$REPO/releases"
    private const val PREFS = "updates"
    private const val WORK = "update_check"
    private const val CHANNEL = "app_updates"
    private const val NOTE_ID = 4801
    private const val SCHEDULE_HOURS = 24
    private val checkMutex = Mutex()

    /** A published release: its version, its page, and the APKs to install, if it has them. */
    data class Release(val version: String, val url: String, val apk: String? = null, val notes: String? = null, val size: Long? = null, val helperApk: String? = null)

    private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun enabled(context: Context) = prefs(context).getBoolean("on", true)

    fun setEnabled(context: Context, on: Boolean) {
        prefs(context).edit().putBoolean("on", on).apply()
        schedule(context)
    }

    /** Keeps the periodic check scheduled (or cancelled). Safe to call on every app start. */
    fun schedule(context: Context) {
        val work = WorkManager.getInstance(context)
        val p = prefs(context)
        if (!enabled(context)) {
            work.cancelUniqueWork(WORK)
            return
        }
        val policy = if (p.getInt("schedule_hours", 0) != SCHEDULE_HOURS) {
            p.edit().putInt("schedule_hours", SCHEDULE_HOURS).apply()
            ExistingPeriodicWorkPolicy.UPDATE
        } else {
            ExistingPeriodicWorkPolicy.KEEP
        }
        val request = PeriodicWorkRequestBuilder<UpdateWorker>(SCHEDULE_HOURS.toLong(), TimeUnit.HOURS)
            .setConstraints(
                Constraints.Builder()
                    .setRequiredNetworkType(NetworkType.CONNECTED)
                    .setRequiresBatteryNotLow(true)
                    .build()
            )
            .build()
        work.enqueueUniquePeriodicWork(WORK, policy, request)
    }

    /** The newest published release, or null if GitHub can't be reached. */
    suspend fun latest(betaChannel: Boolean = BuildConfig.IS_BETA): Release? =
        fetchLatest(etag = null, betaChannel = betaChannel).first

    internal suspend fun fetchLatest(etag: String?, betaChannel: Boolean = BuildConfig.IS_BETA): Pair<Release?, String?> = withContext(Dispatchers.IO) {
        runCatching {
            val endpoint = if (betaChannel) {
                "https://api.github.com/repos/$REPO/releases?per_page=15"
            } else {
                "https://api.github.com/repos/$REPO/releases/latest"
            }
            val c = URL(endpoint).openConnection() as HttpURLConnection
            c.connectTimeout = 10_000
            c.readTimeout = 10_000
            c.setRequestProperty("Accept", "application/vnd.github+json")
            c.setRequestProperty("User-Agent", "SunPods-Android")
            if (!etag.isNullOrBlank()) c.setRequestProperty("If-None-Match", etag)
            try {
                when (c.responseCode) {
                    HttpURLConnection.HTTP_NOT_MODIFIED -> null to etag
                    200 -> {
                        val body = c.inputStream.bufferedReader().use { it.readText() }
                        val nextEtag = c.getHeaderField("ETag")
                        val release = if (betaChannel) {
                            parseBetaReleaseFromJson(body)
                        } else {
                            parseStableReleaseFromJson(body)
                        }
                        release to nextEtag
                    }
                    else -> null to null
                }
            } finally {
                c.disconnect()
            }
        }.getOrElse { null to null }
    }

    internal fun parseStableReleaseFromJson(json: String): Release? = runCatching {
        parseReleaseObject(JSONObject(json), betaChannel = false)
    }.getOrNull()

    internal fun parseBetaReleaseFromJson(json: String): Release? = runCatching {
        val array = JSONArray(json)
        var best: Release? = null
        for (i in 0 until array.length()) {
            val o = array.optJSONObject(i) ?: continue
            val release = parseReleaseObject(o, betaChannel = true) ?: continue
            if (best == null || isNewer(release.version, best.version)) best = release
        }
        best
    }.getOrNull()

    private fun parseReleaseObject(o: JSONObject, betaChannel: Boolean): Release? {
        if (o.optBoolean("draft")) return null
        if (!betaChannel && o.optBoolean("prerelease")) return null
        val assets = o.optJSONArray("assets")
        val apkList = (0 until (assets?.length() ?: 0)).mapNotNull { assets?.optJSONObject(it) }
            .filter { it.optString("name").endsWith(".apk", ignoreCase = true) }
        val asset = if (betaChannel) {
            apkList.firstOrNull {
                val name = it.optString("name")
                name.contains("Beta", ignoreCase = true) && !name.contains("Notifications", ignoreCase = true)
            }
        } else {
            apkList.firstOrNull {
                val name = it.optString("name")
                !name.contains("Notifications", ignoreCase = true) && !name.contains("Beta", ignoreCase = true)
            }
        }
        if (betaChannel && asset == null) return null
        val helperAsset = apkList.firstOrNull { it.optString("name").contains("Notifications", ignoreCase = true) }
        val prefix = "https://github.com/$REPO/releases/download/"
        val apk = asset?.optString("browser_download_url")?.takeIf { it.startsWith(prefix) }
        if (betaChannel && apk == null) return null
        val helperApk = helperAsset?.optString("browser_download_url")?.takeIf { it.startsWith(prefix) }
        val tag = o.optString("tag_name").takeIf { it.isNotBlank() } ?: return null
        val body = if (o.isNull("body")) null else o.optString("body").takeIf { it.isNotBlank() }
        val repoUrlPrefix = "https://github.com/$REPO/"
        val htmlUrl = o.optString("html_url", RELEASES_PAGE)
            .takeIf { it.startsWith(repoUrlPrefix) } ?: RELEASES_PAGE
        return Release(
            version = tag.trimStart('v', 'V'),
            url = htmlUrl,
            apk = apk,
            notes = body,
            size = asset?.optLong("size")?.takeIf { it > 0 },
            helperApk = helperApk
        )
    }

    /** True when [candidate] (like "2.28.1" or "3.8.0-beta.2") is a later version than [current]. */
    fun isNewer(candidate: String, current: String): Boolean {
        val aClean = candidate.substringBefore('+')
        val bClean = current.substringBefore('+')
        fun parts(v: String) = v.substringBefore('-').split('.').map { it.toIntOrNull() ?: 0 }
        val a = parts(aClean)
        val b = parts(bClean)
        for (i in 0 until maxOf(a.size, b.size)) {
            val x = a.getOrElse(i) { 0 }
            val y = b.getOrElse(i) { 0 }
            if (x != y) return x > y
        }
        val aHasPre = '-' in aClean
        val bHasPre = '-' in bClean
        if (!aHasPre && !bHasPre) return false
        if (!aHasPre) return true
        if (!bHasPre) return false
        val aPre = aClean.substringAfter('-').split('.')
        val bPre = bClean.substringAfter('-').split('.')
        for (i in 0 until minOf(aPre.size, bPre.size)) {
            val x = aPre[i]
            val y = bPre[i]
            val xNum = x.toIntOrNull()
            val yNum = y.toIntOrNull()
            val cmp = if (xNum != null && yNum != null) xNum.compareTo(yNum)
                else x.compareTo(y, ignoreCase = true)
            if (cmp != 0) return cmp > 0
        }
        return aPre.size > bPre.size
    }

    /** Asks GitHub using ETag validation and remembers the answer; returns the newest release, newer or not. */
    suspend fun refresh(context: Context): Release? {
        val p = prefs(context)
        val cached = cachedRelease(p)
        val sentEtag = if (cached != null) p.getString("etag", null) else null
        val (release, etag) = fetchLatest(sentEtag)
        val now = System.currentTimeMillis()
        if (release == null) {
            p.edit().putLong("checked_at", now).apply()
            return if (sentEtag != null && etag == sentEtag) cached else null
        }
        p.edit()
            .putLong("checked_at", now)
            .putString("latest_version", release.version)
            .putString("latest_url", release.url)
            .putString("latest_apk", release.apk)
            .putString("latest_helper_apk", release.helperApk)
            .putString("latest_notes", release.notes)
            .putLong("latest_size", release.size ?: 0L)
            .putString("etag", etag)
            .apply()
        return release
    }

    private fun cachedRelease(p: android.content.SharedPreferences): Release? {
        val v = p.getString("latest_version", null) ?: return null
        return Release(
            v, p.getString("latest_url", RELEASES_PAGE) ?: RELEASES_PAGE, p.getString("latest_apk", null),
            p.getString("latest_notes", null), p.getLong("latest_size", 0L).takeIf { it > 0 },
            p.getString("latest_helper_apk", null)
        )
    }

    suspend fun check(context: Context, notify: Boolean): Release? {
        val release = refresh(context) ?: return null
        if (!isNewer(release.version, BuildConfig.VERSION_NAME)) return null
        if (notify && prefs(context).getString("notified", null) != release.version) {
            prefs(context).edit().putString("notified", release.version).apply()
            notifyAvailable(context, release)
        }
        return release
    }

    /** The newest release seen by any check, if it's newer than this app. No network. */
    fun available(context: Context): Release? {
        val r = cachedRelease(prefs(context)) ?: return null
        return r.takeIf { isNewer(it.version, BuildConfig.VERSION_NAME) }
    }

    /** "Later" on the Home card: hide it until a newer version than this one comes out. */
    fun dismiss(context: Context, version: String) = prefs(context).edit().putString("dismissed", version).apply()

    fun dismissed(context: Context, version: String) = prefs(context).getString("dismissed", null) == version

    /** The first plain sentence of the release notes, for a one-line summary. */
    fun headline(notes: String?): String? {
        val line = notes?.lines()?.map { it.trim() }?.firstOrNull {
            it.isNotEmpty() && !it.startsWith("#") && !it.startsWith(">") && !(it.startsWith("**") && it.endsWith("**")) && !it.startsWith("- ") && !it.startsWith("* ")
        } ?: notes?.lines()?.map { it.trim() }?.firstOrNull { it.startsWith("- ") || it.startsWith("* ") }?.drop(2)
        val clean = line?.replace("**", "")?.replace("`", "")?.substringBefore(" (")?.trim() ?: return null
        return clean.substringBefore(". ").trimEnd('.') .takeIf { it.isNotBlank() }?.let { "$it." }
    }

    fun helperApkUrl(context: Context): String? = cachedRelease(prefs(context))?.helperApk

    /** Checks GitHub immediately on app launch (ETag cached and serialized with [checkIfDue]). */
    suspend fun checkOnLaunch(context: Context): Release? = runCheck(context, respectThrottle = false)

    /** Checks again if the last check was over 10 minutes ago (lightweight with ETag validation, serialized). */
    suspend fun checkIfDue(context: Context): Release? = runCheck(context, respectThrottle = true)

    private suspend fun runCheck(context: Context, respectThrottle: Boolean): Release? {
        if (!enabled(context)) return available(context)
        return checkMutex.withLock {
            if (respectThrottle) {
                val last = prefs(context).getLong("checked_at", 0L)
                if (System.currentTimeMillis() - last < 10 * 60_000L) return@withLock available(context)
            }
            check(context, notify = false) ?: available(context)
        }
    }

    fun open(context: Context, url: String) {
        runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }

    private fun notifyAvailable(context: Context, release: Release) {
        if (Build.VERSION.SDK_INT >= 33 &&
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, "App Updates", NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = "When a new version of SunPods is out."
            }
        )
        // Opens SunPods, where the update card does the rest.
        val tap = PendingIntent.getActivity(
            context, 31, Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val appName = if (BuildConfig.IS_BETA) "SunPods Beta" else "SunPods"
        manager.notify(
            NOTE_ID,
            android.app.Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_sunpods_mark)
                .setContentTitle("$appName ${release.version} is out")
                .setContentText("Tap to update.")
                .setContentIntent(tap)
                .setAutoCancel(true)
                .build()
        )
    }
}

class UpdateWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        if (Updates.enabled(applicationContext)) Updates.check(applicationContext, notify = true)
        return Result.success()
    }
}

/**
 * SunPods updating itself: download the release APK, make sure it's really SunPods (same package,
 * same signing key, higher version), then hand it to Android's installer. Android asks once for
 * permission to install apps, then confirms each update; on Android 12 and later, once SunPods
 * installed itself, updates can go through without that confirmation.
 */
internal object SelfUpdate {
    sealed interface State {
        data object Idle : State
        data class Downloading(val fraction: Float?) : State
        data object Installing : State
        data object NeedsPermission : State
        data class Failed(val message: String) : State
    }

    fun canInstall(context: Context): Boolean = context.packageManager.canRequestPackageInstalls()

    fun openInstallPermission(context: Context) {
        runCatching {
            context.startActivity(
                Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
        }
    }

    suspend fun download(context: Context, url: String, fileName: String = "SunPods-update.apk", progress: (Float?) -> Unit): java.io.File = withContext(Dispatchers.IO) {
        val dir = java.io.File(context.cacheDir, "updates").apply { mkdirs(); listFiles()?.forEach { it.delete() } }
        val out = java.io.File(dir, fileName)
        var c = URL(url).openConnection() as HttpURLConnection
        c.instanceFollowRedirects = true
        c.connectTimeout = 15_000
        c.readTimeout = 30_000
        c.setRequestProperty("User-Agent", "SunPods-Android")
        try {
            if (c.responseCode !in 200..299) error("HTTP ${c.responseCode}")
            val total = c.contentLengthLong.takeIf { it > 0 }
            c.inputStream.use { input ->
                out.outputStream().use { output ->
                    val buf = ByteArray(64 * 1024)
                    var done = 0L
                    while (true) {
                        val n = input.read(buf)
                        if (n < 0) break
                        output.write(buf, 0, n)
                        done += n
                        progress(total?.let { done.toFloat() / it })
                    }
                }
            }
        } finally {
            c.disconnect()
        }
        out
    }

    /** True when [apk] is SunPods, signed with the same key as this install, and newer. */
    @Suppress("DEPRECATION")
    fun isGenuine(context: Context, apk: java.io.File): Boolean =
        isGenuineFor(context, apk, context.packageName, requireNewer = true)

    /** True when [apk] is the optional SunPods Notifications helper signed with the same key. */
    fun isGenuineHelper(context: Context, apk: java.io.File): Boolean =
        isGenuineFor(context, apk, NotificationBridge.HELPER_PACKAGE, requireNewer = false)

    @Suppress("DEPRECATION")
    private fun isGenuineFor(context: Context, apk: java.io.File, expectedPackage: String, requireNewer: Boolean): Boolean {
        val pm = context.packageManager
        val flags = PackageManager.GET_SIGNING_CERTIFICATES
        val incoming = pm.getPackageArchiveInfo(apk.path, flags) ?: return false
        if (incoming.packageName != expectedPackage) return false
        val current = pm.getPackageInfo(context.packageName, flags)
        if (requireNewer && incoming.longVersionCode <= current.longVersionCode) return false
        val mine = NotificationBridge.signingDigests(current)
        return mine.isNotEmpty() && NotificationBridge.signingDigests(incoming) == mine
    }

    fun install(context: Context, apk: java.io.File) = installFor(context, apk, context.packageName, "SunPods.apk")

    fun installHelper(context: Context, apk: java.io.File) =
        installFor(context, apk, NotificationBridge.HELPER_PACKAGE, "SunPods-Notifications.apk")

    private fun installFor(context: Context, apk: java.io.File, targetPackage: String, sessionEntry: String) {
        val installer = context.packageManager.packageInstaller
        val params = android.content.pm.PackageInstaller.SessionParams(android.content.pm.PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(targetPackage)
            if (Build.VERSION.SDK_INT >= 31) setRequireUserAction(android.content.pm.PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        }
        val id = installer.createSession(params)
        installer.openSession(id).use { session ->
            apk.inputStream().use { input ->
                session.openWrite(sessionEntry, 0, apk.length()).use { out ->
                    input.copyTo(out)
                    session.fsync(out)
                }
            }
            val done = PendingIntent.getBroadcast(
                context, id, Intent(context, InstallResultReceiver::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
            )
            session.commit(done.intentSender)
        }
    }
}

/** Android's answer to an install: show its confirmation when it needs one, note failures. */
class InstallResultReceiver : android.content.BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val status = intent.getIntExtra(android.content.pm.PackageInstaller.EXTRA_STATUS, -999)
        when (status) {
            android.content.pm.PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                @Suppress("DEPRECATION")
                val confirm: Intent? = if (Build.VERSION.SDK_INT >= 33)
                    intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java)
                else intent.getParcelableExtra(Intent.EXTRA_INTENT)
                confirm?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)?.let { runCatching { context.startActivity(it) } }
            }
            android.content.pm.PackageInstaller.STATUS_SUCCESS -> Unit
            else -> {
                val msg = intent.getStringExtra(android.content.pm.PackageInstaller.EXTRA_STATUS_MESSAGE)
                DiagnosticsStore.add(context, "Update install failed: $status $msg")
                android.widget.Toast.makeText(context, "Couldn't install the update. Try again from Home.", android.widget.Toast.LENGTH_LONG).show()
            }
        }
    }
}
