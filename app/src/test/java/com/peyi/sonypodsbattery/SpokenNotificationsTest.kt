package com.peyi.sonypodsbattery

import android.app.Notification
import android.app.NotificationManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SpokenNotificationsTest {

    private fun baseSnapshot(
        key: String = "0|com.whatsapp|1|null|1000",
        packageName: String = "com.whatsapp",
        appName: String = "WhatsApp",
        postTime: Long = 10_000L,
        flags: Int = 0,
        category: String? = Notification.CATEGORY_MESSAGE,
        importance: Int = NotificationManager.IMPORTANCE_HIGH,
        template: String? = null,
        title: String? = "Alice",
        text: String? = "On my way",
        bigText: String? = null,
        conversationTitle: String? = null,
        messagingUser: String? = null,
        messages: List<ChatMessageSnapshot> = emptyList(),
        textLines: List<String> = emptyList()
    ) = NotificationSnapshot(
        key = key,
        packageName = packageName,
        appName = appName,
        postTime = postTime,
        flags = flags,
        category = category,
        importance = importance,
        template = template,
        title = title,
        text = text,
        bigText = bigText,
        conversationTitle = conversationTitle,
        messagingUser = messagingUser,
        messages = messages,
        textLines = textLines
    )

    private fun baseContext(
        enabled: Boolean = true,
        ownPackage: String = "com.peyi.sonypodsbattery",
        allowedPackages: Set<String> = setOf("com.whatsapp"),
        mode: ReadoutMode = ReadoutMode.FULL_MESSAGE,
        connectedAt: Long = 5_000L,
        nowMs: Long = 11_000L,
        accessibilitySpokenActive: Boolean = false,
        inCall: Boolean = false,
        dndOrQuietHours: Boolean = false,
        sonyAudioConnected: Boolean = true
    ) = FilterContext(
        enabled = enabled,
        ownPackage = ownPackage,
        allowedPackages = allowedPackages,
        mode = mode,
        connectedAt = connectedAt,
        nowMs = nowMs,
        accessibilitySpokenActive = accessibilitySpokenActive,
        inCall = inCall,
        dndOrQuietHours = dndOrQuietHours,
        sonyAudioConnected = sonyAudioConnected
    )

    @Test
    fun parseMessagingStyle_extractsSenderGroupAndFiltersOwnReply() {
        val incoming = baseSnapshot(
            template = "android.app.Notification\$MessagingStyle",
            title = "Family",
            conversationTitle = "Family",
            messagingUser = "Me",
            messages = listOf(
                ChatMessageSnapshot("Me", "Any update?"),
                ChatMessageSnapshot("Alice", "Just landed\nnow")
            )
        )
        val parsed = SpokenNotificationParser.parse(incoming)
        assertFalse(parsed.isOwnReply)
        assertEquals("Alice in Family", parsed.sender)
        assertEquals("Just landed now", parsed.body)
        assertEquals(
            "WhatsApp, Alice in Family",
            SpokenNotificationParser.formatUtterance(parsed, ReadoutMode.SENDER_ONLY)
        )
        assertEquals(
            "WhatsApp, Alice in Family: Just landed now",
            SpokenNotificationParser.formatUtterance(parsed, ReadoutMode.FULL_MESSAGE)
        )

        val selfReply = incoming.copy(
            messages = incoming.messages + ChatMessageSnapshot("me", "Great, see you soon")
        )
        assertTrue(SpokenNotificationParser.parse(selfReply).isOwnReply)
    }

    @Test
    fun parseInboxStyle_usesLastNonBlankLine() {
        val inbox = baseSnapshot(
            packageName = "com.google.android.gm",
            appName = "Gmail",
            template = "android.app.Notification\$InboxStyle",
            title = "2 new messages",
            text = "Summary",
            textLines = listOf("First email subject", "Second email subject", "   ")
        )
        val parsed = SpokenNotificationParser.parse(inbox)
        assertEquals("2 new messages", parsed.sender)
        assertEquals("Second email subject", parsed.body)
        assertEquals(
            "Gmail, 2 new messages: Second email subject",
            SpokenNotificationParser.formatUtterance(parsed, ReadoutMode.FULL_MESSAGE)
        )
    }

    @Test
    fun formatUtterance_handlesSenderOnly_fullMessage_andTruncation() {
        val longBody = "a".repeat(300)
        val snap = baseSnapshot(title = "WhatsApp", bigText = longBody)
        val parsed = SpokenNotificationParser.parse(snap)

        assertEquals(
            "WhatsApp",
            SpokenNotificationParser.formatUtterance(parsed, ReadoutMode.SENDER_ONLY)
        )
        val full = SpokenNotificationParser.formatUtterance(parsed, ReadoutMode.FULL_MESSAGE, maxBodyChars = 40)
        assertEquals("WhatsApp: " + "a".repeat(40), full)
    }

    @Test
    fun filter_enforcesAllSkipReasons() {
        val filter = SpokenNotificationFilter()
        val snap = baseSnapshot()
        val parsed = SpokenNotificationParser.parse(snap)
        val ok = baseContext()

        assertEquals(
            FilterResult.Skip(SkipReason.DISABLED),
            filter.evaluate(snap, parsed, ok.copy(enabled = false))
        )
        assertEquals(
            FilterResult.Skip(SkipReason.MY_NOTIFICATION),
            filter.evaluate(snap.copy(packageName = ok.ownPackage), parsed, ok)
        )
        val ownReplySnap = snap.copy(
            template = "android.app.Notification\$MessagingStyle",
            messagingUser = "Peyi",
            messages = listOf(ChatMessageSnapshot("Peyi", "Omw"))
        )
        assertEquals(
            FilterResult.Skip(SkipReason.MY_NOTIFICATION),
            filter.evaluate(ownReplySnap, SpokenNotificationParser.parse(ownReplySnap), ok)
        )
        assertEquals(
            FilterResult.Skip(SkipReason.NOT_TARGET),
            filter.evaluate(snap.copy(packageName = "com.example.other"), parsed, ok)
        )
        assertEquals(
            FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION),
            filter.evaluate(snap.copy(flags = Notification.FLAG_ONGOING_EVENT), parsed, ok)
        )
        assertEquals(
            FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION),
            filter.evaluate(snap.copy(flags = Notification.FLAG_GROUP_SUMMARY), parsed, ok)
        )
        assertEquals(
            FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION),
            filter.evaluate(snap.copy(category = Notification.CATEGORY_CALL), parsed, ok)
        )
        assertEquals(
            FilterResult.Skip(SkipReason.SILENT),
            filter.evaluate(snap.copy(importance = NotificationManager.IMPORTANCE_LOW), parsed, ok)
        )
        assertEquals(
            FilterResult.Skip(SkipReason.PAST_TIMESTAMP),
            filter.evaluate(snap.copy(postTime = 4_999L), parsed, ok)
        )
        assertEquals(
            FilterResult.Skip(SkipReason.PAST_TIMESTAMP),
            filter.evaluate(snap, parsed, ok.copy(nowMs = 30_000L))
        )
        assertEquals(
            FilterResult.Skip(SkipReason.ACCESSIBILITY_ENABLED),
            filter.evaluate(snap, parsed, ok.copy(accessibilitySpokenActive = true))
        )
        assertEquals(
            FilterResult.Skip(SkipReason.IN_CALL),
            filter.evaluate(snap, parsed, ok.copy(inCall = true))
        )
        assertEquals(
            FilterResult.Skip(SkipReason.DND_OR_QUIET_HOURS),
            filter.evaluate(snap, parsed, ok.copy(dndOrQuietHours = true))
        )
        assertEquals(
            FilterResult.Skip(SkipReason.NO_SONY_AUDIO),
            filter.evaluate(snap, parsed, ok.copy(sonyAudioConnected = false))
        )
    }

    @Test
    fun filter_deduplicatesWithinWindow_andAllowsChangedOrExpiredAlert() {
        val filter = SpokenNotificationFilter()
        val snap = baseSnapshot()
        val parsed = SpokenNotificationParser.parse(snap)
        val ok = baseContext()

        val first = filter.evaluate(snap, parsed, ok)
        assertTrue(first is FilterResult.Allow)

        assertEquals(
            FilterResult.Skip(SkipReason.SAME_ID),
            filter.evaluate(snap.copy(postTime = 11_000L), parsed, ok.copy(nowMs = 15_000L))
        )

        val updated = snap.copy(text = "At the door now", postTime = 12_000L)
        assertTrue(
            filter.evaluate(updated, SpokenNotificationParser.parse(updated), ok.copy(nowMs = 15_000L))
                is FilterResult.Allow
        )

        val expired = updated.copy(postTime = 26_000L)
        assertTrue(
            filter.evaluate(expired, SpokenNotificationParser.parse(expired), ok.copy(nowMs = 26_500L))
                is FilterResult.Allow
        )
    }

    @Test
    fun onRemoved_cancelsQueuedSpeechByKey() {
        val cancelled = mutableListOf<String>()
        val sink = object : SpeechSink {
            override fun enqueue(key: String, text: String) {}
            override fun cancel(key: String) {
                cancelled += key
            }
            override fun shutdown() {}
        }

        SpokenNotifications.onRemoved("  ", sink)
        assertTrue(cancelled.isEmpty())

        SpokenNotifications.onRemoved("0|com.whatsapp|1|null|1000", sink)
        assertEquals(listOf("0|com.whatsapp|1|null|1000"), cancelled)
        assertNull(SpokenNotificationParser.formatUtterance(ParsedNotification("", null, null), ReadoutMode.SENDER_ONLY))
    }
}
