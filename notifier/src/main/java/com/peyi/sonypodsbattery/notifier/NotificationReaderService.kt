package com.peyi.sonypodsbattery.notifier

import android.app.Notification
import android.app.NotificationManager
import android.app.Person
import android.content.ComponentName
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Parcelable
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.util.concurrent.Executors

class NotificationReaderService : NotificationListenerService() {

    private companion object {
        val SKIP_CATEGORIES = setOf(
            Notification.CATEGORY_CALL,
            Notification.CATEGORY_TRANSPORT,
            Notification.CATEGORY_PROGRESS,
            Notification.CATEGORY_SERVICE,
            Notification.CATEGORY_SYSTEM,
            Notification.CATEGORY_ALARM
        )
        const val BLOCKED_FLAGS =
            Notification.FLAG_ONGOING_EVENT or
                Notification.FLAG_FOREGROUND_SERVICE or
                Notification.FLAG_GROUP_SUMMARY
    }

    @Volatile
    private var connectedAt: Long = 0L

    private val worker = Executors.newSingleThreadExecutor()

    override fun onListenerConnected() {
        super.onListenerConnected()
        connectedAt = System.currentTimeMillis()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?, rankingMap: RankingMap?) {
        val posted = sbn ?: return
        if (posted.packageName == packageName) return

        val hosts = BridgeHosts.all(this)
        val targets = hosts.entries.mapNotNull { (hostPkg, cfg) ->
            if (cfg.enabled && posted.packageName != hostPkg && posted.packageName in cfg.allowedPackages) hostPkg
            else null
        }
        if (targets.isEmpty()) return

        val notification = posted.notification ?: return
        if ((notification.flags and BLOCKED_FLAGS) != 0) return
        if (notification.category != null && notification.category in SKIP_CATEGORIES) return

        val importance = resolveImportance(posted.key, rankingMap)
        if (importance <= NotificationManager.IMPORTANCE_LOW) return

        val anchor = connectedAt.takeIf { it > 0L } ?: (posted.postTime - 1_000L).coerceAtLeast(1L)
        if (posted.postTime < anchor) return

        worker.execute {
            val payload = runCatching { toPayload(posted, importance, anchor) }.getOrNull() ?: return@execute
            for (hostPkg in targets) {
                val intent = Intent(BridgeContract.ACTION_POSTED)
                    .setComponent(ComponentName(hostPkg, BridgeContract.RECEIVER_CLASS))
                    .putExtras(payload)
                sendBroadcast(intent, BridgeContract.PERMISSION)
            }
        }
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {
        val key = sbn?.key ?: return
        val targets = BridgeHosts.all(this).entries.mapNotNull { (hostPkg, cfg) ->
            if (cfg.enabled) hostPkg else null
        }
        if (targets.isEmpty()) return

        worker.execute {
            for (hostPkg in targets) {
                val intent = Intent(BridgeContract.ACTION_REMOVED)
                    .setComponent(ComponentName(hostPkg, BridgeContract.RECEIVER_CLASS))
                    .putExtra("key", key)
                sendBroadcast(intent, BridgeContract.PERMISSION)
            }
        }
    }

    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        connectedAt = 0L
        notifyDisconnected()
    }

    override fun onDestroy() {
        worker.shutdownNow()
        notifyDisconnected()
        super.onDestroy()
    }

    private fun notifyDisconnected() {
        val hosts = BridgeHosts.all(this)
        for ((hostPkg, cfg) in hosts) {
            if (!cfg.enabled) continue
            val intent = Intent(BridgeContract.ACTION_DISCONNECTED)
                .setComponent(ComponentName(hostPkg, BridgeContract.RECEIVER_CLASS))
            sendBroadcast(intent, BridgeContract.PERMISSION)
        }
    }

    private fun resolveImportance(key: String, rankingMap: RankingMap?): Int {
        val ranking = Ranking()
        if (rankingMap == null || !rankingMap.getRanking(key, ranking)) {
            return NotificationManager.IMPORTANCE_DEFAULT
        }
        val effective = ranking.importance
        val channel = ranking.channel?.importance ?: NotificationManager.IMPORTANCE_UNSPECIFIED
        return when {
            effective != NotificationManager.IMPORTANCE_UNSPECIFIED &&
                channel != NotificationManager.IMPORTANCE_UNSPECIFIED -> minOf(effective, channel)
            effective != NotificationManager.IMPORTANCE_UNSPECIFIED -> effective
            channel != NotificationManager.IMPORTANCE_UNSPECIFIED -> channel
            else -> NotificationManager.IMPORTANCE_DEFAULT
        }
    }

    private fun toPayload(sbn: StatusBarNotification, importance: Int, connectedAt: Long): Bundle {
        val notification = sbn.notification
        val extras = notification.extras ?: Bundle.EMPTY
        val template = extras.getString(Notification.EXTRA_TEMPLATE)
        val isMediaOrCallStyle = extras.containsKey(Notification.EXTRA_MEDIA_SESSION) ||
            template == "android.app.Notification\$MediaStyle" ||
            template == "android.app.Notification\$CallStyle"

        val appName = resolveAppLabel(sbn.packageName)
        val selfPerson = parcelableCompat(extras, Notification.EXTRA_MESSAGING_PERSON, Person::class.java)
        val messagingUser = selfPerson?.name?.toString()
            ?: extras.getCharSequence(Notification.EXTRA_SELF_DISPLAY_NAME)?.toString()

        val messageBundles = parcelableArrayCompat(extras, Notification.EXTRA_MESSAGES)
        val msgSenders = ArrayList<String>(messageBundles.size)
        val msgTexts = ArrayList<String>(messageBundles.size)
        for (item in messageBundles) {
            val bundle = item as? Bundle ?: continue
            val person = parcelableCompat(bundle, "sender_person", Person::class.java)
            val sender = person?.name?.toString()
                ?: bundle.getCharSequence("sender")?.toString()
                ?: ""
            val text = bundle.getCharSequence("text")?.toString() ?: ""
            msgSenders.add(sender)
            msgTexts.add(text)
        }

        val textLines = ArrayList(
            extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)
                ?.mapNotNull { it?.toString() }
                .orEmpty()
        )

        return Bundle().apply {
            putString("key", sbn.key)
            putString("packageName", sbn.packageName)
            putString("appName", appName)
            putLong("postTime", sbn.postTime)
            putLong("connectedAt", connectedAt)
            putInt("flags", notification.flags)
            putString("category", notification.category)
            putInt("importance", importance)
            putString("template", template)
            putString("title", extras.getCharSequence(Notification.EXTRA_TITLE)?.toString())
            putString("text", extras.getCharSequence(Notification.EXTRA_TEXT)?.toString())
            putString("bigText", extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString())
            putString("conversationTitle", extras.getCharSequence(Notification.EXTRA_CONVERSATION_TITLE)?.toString())
            putString("messagingUser", messagingUser)
            putStringArrayList("msgSenders", msgSenders)
            putStringArrayList("msgTexts", msgTexts)
            putStringArrayList("textLines", textLines)
            putBoolean("isMediaOrCallStyle", isMediaOrCallStyle)
        }
    }

    private fun resolveAppLabel(packageName: String): String = runCatching {
        val info = packageManager.getApplicationInfo(packageName, 0)
        packageManager.getApplicationLabel(info).toString()
    }.getOrDefault(packageName)

    @Suppress("DEPRECATION")
    private fun <T : Parcelable> parcelableCompat(bundle: Bundle, key: String, clazz: Class<T>): T? =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            bundle.getParcelable(key, clazz)
        } else {
            bundle.getParcelable(key)
        }

    @Suppress("DEPRECATION")
    private fun parcelableArrayCompat(bundle: Bundle, key: String): Array<Parcelable> =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            bundle.getParcelableArray(key, Parcelable::class.java) ?: emptyArray()
        } else {
            bundle.getParcelableArray(key) ?: emptyArray()
        }
}
