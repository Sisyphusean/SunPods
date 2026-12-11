package com.peyi.sonypodsbattery

import android.app.Notification
import android.app.NotificationManager
import android.app.Person
import android.os.Build
import android.os.Bundle
import android.os.Parcelable
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

class NotificationReaderService : NotificationListenerService() {

    @Volatile
    private var connectedAt: Long = 0L

    override fun onListenerConnected() {
        super.onListenerConnected()
        connectedAt = System.currentTimeMillis()
        SpokenNotificationSpeaker.initContext(this)
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?, rankingMap: RankingMap?) {
        val posted = sbn ?: return
        if (!SpokenNotificationStore.enabled(this)) return

        val snapshot = toSnapshot(posted, rankingMap)
        val anchor = connectedAt.takeIf { it > 0L } ?: System.currentTimeMillis()
        SpokenNotifications.onPosted(this, snapshot, anchor)
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {
        SpokenNotifications.onRemoved(sbn?.key)
    }

    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        connectedAt = 0L
        SpokenNotifications.shutdown()
    }

    override fun onDestroy() {
        SpokenNotifications.shutdown()
        super.onDestroy()
    }

    private fun toSnapshot(sbn: StatusBarNotification, rankingMap: RankingMap?): NotificationSnapshot {
        val notification = sbn.notification
        val extras = notification.extras ?: Bundle.EMPTY

        val ranking = Ranking()
        val rawImportance = if (rankingMap != null && rankingMap.getRanking(sbn.key, ranking)) {
            ranking.channel?.importance ?: ranking.importance
        } else {
            NotificationManager.IMPORTANCE_DEFAULT
        }
        val importance = if (rawImportance == NotificationManager.IMPORTANCE_UNSPECIFIED) {
            NotificationManager.IMPORTANCE_DEFAULT
        } else {
            rawImportance
        }

        val appName = resolveAppLabel(sbn.packageName)
        val selfPerson = parcelableCompat(extras, Notification.EXTRA_MESSAGING_PERSON, Person::class.java)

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
            ?.map { it.toString() }
            .orEmpty()

        return NotificationSnapshot(
            key = sbn.key,
            packageName = sbn.packageName,
            appName = appName,
            postTime = sbn.postTime,
            flags = notification.flags,
            category = notification.category,
            importance = importance,
            template = extras.getString(Notification.EXTRA_TEMPLATE),
            title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString(),
            text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString(),
            bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString(),
            conversationTitle = extras.getCharSequence(Notification.EXTRA_CONVERSATION_TITLE)?.toString(),
            messagingUser = selfPerson?.name?.toString(),
            messages = messages,
            textLines = textLines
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
