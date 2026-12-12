package com.peyi.sonypodsbattery

import android.app.Notification
import android.app.NotificationManager
import android.app.Person
import android.os.Build
import android.os.Bundle
import android.os.Parcelable
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.util.concurrent.Executors

class NotificationReaderService : NotificationListenerService() {

    @Volatile
    private var connectedAt: Long = 0L

    private val worker = Executors.newSingleThreadExecutor()

    override fun onListenerConnected() {
        super.onListenerConnected()
        connectedAt = System.currentTimeMillis()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?, rankingMap: RankingMap?) {
        val posted = sbn ?: return
        if (!SpokenNotificationStore.enabled(this)) return
        if (posted.packageName == packageName) return
        if (posted.packageName !in SpokenNotificationStore.allowedPackages(this)) return

        val notification = posted.notification ?: return
        if ((notification.flags and SpokenNotificationFilter.BLOCKED_FLAGS) != 0) return
        if (notification.category != null && notification.category in SpokenNotificationFilter.SKIP_CATEGORIES) return

        val importance = resolveImportance(posted.key, rankingMap)
        if (importance <= NotificationManager.IMPORTANCE_LOW) return

        val anchor = connectedAt.takeIf { it > 0L } ?: (posted.postTime - 1_000L).coerceAtLeast(1L)
        if (posted.postTime < anchor) return

        worker.execute {
            val snapshot = runCatching { toSnapshot(posted, importance) }.getOrNull() ?: return@execute
            SpokenNotifications.onPosted(applicationContext, snapshot, anchor)
        }
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {
        if (!SpokenNotificationStore.enabled(this)) return
        val key = sbn?.key ?: return
        worker.execute {
            SpokenNotifications.onRemoved(key)
        }
    }

    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        connectedAt = 0L
        SpokenNotifications.shutdown()
    }

    override fun onDestroy() {
        worker.shutdownNow()
        SpokenNotifications.shutdown()
        super.onDestroy()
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

    private fun toSnapshot(sbn: StatusBarNotification, importance: Int): NotificationSnapshot {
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
        val messages = messageBundles.mapNotNull { item ->
            val bundle = item as? Bundle ?: return@mapNotNull null
            val person = parcelableCompat(bundle, "sender_person", Person::class.java)
            val sender = person?.name?.toString()
                ?: bundle.getCharSequence("sender")?.toString()
            val text = bundle.getCharSequence("text")?.toString()
            ChatMessageSnapshot(sender = sender, text = text)
        }

        val textLines = extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)
            ?.mapNotNull { it?.toString() }
            .orEmpty()

        return NotificationSnapshot(
            key = sbn.key,
            packageName = sbn.packageName,
            appName = appName,
            postTime = sbn.postTime,
            flags = notification.flags,
            category = notification.category,
            importance = importance,
            template = template,
            title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString(),
            text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString(),
            bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString(),
            conversationTitle = extras.getCharSequence(Notification.EXTRA_CONVERSATION_TITLE)?.toString(),
            messagingUser = messagingUser,
            messages = messages,
            textLines = textLines,
            isMediaOrCallStyle = isMediaOrCallStyle
        )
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
