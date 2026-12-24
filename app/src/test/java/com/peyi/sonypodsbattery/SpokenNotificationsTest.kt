package com.peyi.sonypodsbattery

import android.app.Notification
import android.app.NotificationManager
import android.media.AudioDeviceInfo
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
        textLines: List<String> = emptyList(),
        isMediaOrCallStyle: Boolean = false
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
        textLines = textLines,
        isMediaOrCallStyle = isMediaOrCallStyle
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

        val sameConvo = incoming.copy(
            conversationTitle = "alice",
            messages = listOf(ChatMessageSnapshot("Alice", "Hello"))
        )
        assertEquals("Alice", SpokenNotificationParser.parse(sameConvo).sender)

        val emptyMessages = incoming.copy(messages = emptyList(), text = "2 new messages")
        val fallbackParsed = SpokenNotificationParser.parse(emptyMessages)
        assertEquals("Family", fallbackParsed.sender)
        assertEquals("2 new messages", fallbackParsed.body)
    }

    @Test
    fun parseInboxStyle_usesLastNonBlankLine_orFallsBackWhenBlank() {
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

        val blankInbox = inbox.copy(textLines = listOf(" ", "\t"), bigText = "Expanded body")
        assertEquals("Expanded body", SpokenNotificationParser.parse(blankInbox).body)
    }

    @Test
    fun formatUtterance_handlesSenderOnly_fullMessage_truncation_andModeLookup() {
        val longBody = "a".repeat(300)
        val snap = baseSnapshot(title = "WhatsApp", bigText = longBody)
        val parsed = SpokenNotificationParser.parse(snap)

        assertEquals(
            "WhatsApp",
            SpokenNotificationParser.formatUtterance(parsed, ReadoutMode.SENDER_ONLY)
        )
        val full = SpokenNotificationParser.formatUtterance(parsed, ReadoutMode.FULL_MESSAGE, maxBodyChars = 40)
        assertEquals("WhatsApp: " + "a".repeat(40), full)
        assertNull(SpokenNotificationParser.formatUtterance(ParsedNotification("   ", " ", null), ReadoutMode.FULL_MESSAGE))
        assertEquals(ReadoutMode.SENDER_ONLY, ReadoutMode.fromStored(null))
        assertEquals(ReadoutMode.SENDER_ONLY, ReadoutMode.fromStored("UNKNOWN"))
        assertEquals(ReadoutMode.FULL_MESSAGE, ReadoutMode.fromStored("FULL_MESSAGE"))
    }

    @Test
    fun filter_enforcesAllSkipReasons() {
        val filter = SpokenNotificationFilter()
        val snap = baseSnapshot()
        val parsed = SpokenNotificationParser.parse(snap)
        val ok = baseContext()

        assertEquals(FilterResult.Skip(SkipReason.DISABLED), filter.evaluate(snap, parsed, ok.copy(enabled = false)))
        assertEquals(FilterResult.Skip(SkipReason.MY_NOTIFICATION), filter.evaluate(snap.copy(packageName = ok.ownPackage), parsed, ok))

        val ownReplySnap = snap.copy(
            template = "android.app.Notification\$MessagingStyle",
            messagingUser = "Peyi",
            messages = listOf(ChatMessageSnapshot("Peyi", "Omw"))
        )
        assertEquals(
            FilterResult.Skip(SkipReason.MY_NOTIFICATION),
            filter.evaluate(ownReplySnap, SpokenNotificationParser.parse(ownReplySnap), ok)
        )
        assertEquals(FilterResult.Skip(SkipReason.NOT_TARGET), filter.evaluate(snap.copy(packageName = "com.example.other"), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION), filter.evaluate(snap.copy(flags = Notification.FLAG_ONGOING_EVENT), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION), filter.evaluate(snap.copy(flags = Notification.FLAG_FOREGROUND_SERVICE), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION), filter.evaluate(snap.copy(flags = Notification.FLAG_GROUP_SUMMARY), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION), filter.evaluate(snap.copy(isMediaOrCallStyle = true), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION), filter.evaluate(snap.copy(category = Notification.CATEGORY_CALL), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION), filter.evaluate(snap.copy(category = Notification.CATEGORY_TRANSPORT), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION), filter.evaluate(snap.copy(category = Notification.CATEGORY_ALARM), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.NON_ALERT_NOTIFICATION), filter.evaluate(snap.copy(appName = ""), ParsedNotification("", null, null), ok))
        assertEquals(FilterResult.Skip(SkipReason.SILENT), filter.evaluate(snap.copy(importance = NotificationManager.IMPORTANCE_LOW), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.SILENT), filter.evaluate(snap.copy(importance = NotificationManager.IMPORTANCE_MIN), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.SILENT), filter.evaluate(snap.copy(importance = NotificationManager.IMPORTANCE_NONE), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.PAST_TIMESTAMP), filter.evaluate(snap.copy(postTime = 4_999L), parsed, ok))
        assertEquals(FilterResult.Skip(SkipReason.PAST_TIMESTAMP), filter.evaluate(snap, parsed, ok.copy(nowMs = 30_000L)))
        assertEquals(FilterResult.Skip(SkipReason.ACCESSIBILITY_ENABLED), filter.evaluate(snap, parsed, ok.copy(accessibilitySpokenActive = true)))
        assertEquals(FilterResult.Skip(SkipReason.IN_CALL), filter.evaluate(snap, parsed, ok.copy(inCall = true)))
        assertEquals(FilterResult.Skip(SkipReason.DND_OR_QUIET_HOURS), filter.evaluate(snap, parsed, ok.copy(dndOrQuietHours = true)))
        assertEquals(FilterResult.Skip(SkipReason.NO_SONY_AUDIO), filter.evaluate(snap, parsed, ok.copy(sonyAudioConnected = false)))
    }

    @Test
    fun filter_deduplicatesWithinWindow_andSupportsSenderOnly_reset_andDistinctKeys() {
        val filter = SpokenNotificationFilter()
        val snap = baseSnapshot()
        val parsed = SpokenNotificationParser.parse(snap)
        val ok = baseContext(mode = ReadoutMode.SENDER_ONLY)

        val first = filter.evaluate(snap, parsed, ok)
        assertEquals(FilterResult.Allow("WhatsApp, Alice"), first)

        assertEquals(
            FilterResult.Skip(SkipReason.SAME_ID),
            filter.evaluate(snap.copy(text = "Different body", postTime = 11_000L), SpokenNotificationParser.parse(snap.copy(text = "Different body")), ok.copy(nowMs = 15_000L))
        )

        assertTrue(
            filter.evaluate(snap.copy(key = "0|com.whatsapp|2|null|1000"), parsed, ok.copy(nowMs = 15_000L))
                is FilterResult.Allow
        )

        filter.removeKey(snap.key)
        assertTrue(filter.evaluate(snap, parsed, ok.copy(nowMs = 15_000L)) is FilterResult.Allow)

        filter.reset()
        assertTrue(filter.evaluate(snap, parsed, ok.copy(nowMs = 15_000L)) is FilterResult.Allow)

        val fullCtx = ok.copy(mode = ReadoutMode.FULL_MESSAGE, nowMs = 30_000L)
        assertTrue(filter.evaluate(snap.copy(postTime = 29_500L), parsed, fullCtx) is FilterResult.Allow)
    }

    @Test
    fun onRemoved_cancelsQueuedSpeechByKey() {
        val cancelled = mutableListOf<String>()
        SpokenNotifications.onRemoved("  ") { cancelled += it }
        assertTrue(cancelled.isEmpty())

        SpokenNotifications.onRemoved("0|com.whatsapp|1|null|1000") { cancelled += it }
        assertEquals(listOf("0|com.whatsapp|1|null|1000"), cancelled)
    }

    @Test
    fun speechTimeout_hasFloorCeiling_andGrowsWithMessageLength() {
        assertEquals(10_000L, speechTimeoutMs(""))
        assertEquals(10_300L, speechTimeoutMs("Hi"))
        val medium = speechTimeoutMs("a".repeat(100))
        assertTrue(medium > 10_000L && medium < 120_000L)
        assertTrue(medium > speechTimeoutMs("a".repeat(50)))
        assertEquals(120_000L, speechTimeoutMs("a".repeat(10_000)))
    }

    @Test
    fun isSonyAudioDevice_matchesModelName_orSavedAddress_onlyOnBluetoothOutputs() {
        val saved = listOf(SavedDevice("wf1000xm6", EarbudModel.WF_1000XM6, address = "AA:BB:CC:DD:EE:01"))
        val addrs = mapOf("wf1000xm6" to listOf("11:22:33:44:55:66"))

        assertTrue(SpokenNotifications.isSonyAudioDevice(AudioDeviceInfo.TYPE_BLUETOOTH_A2DP, "WF-1000XM6", null, saved, addrs))
        assertTrue(SpokenNotifications.isSonyAudioDevice(AudioDeviceInfo.TYPE_BLUETOOTH_A2DP, "My Renamed Buds", "11:22:33:44:55:66", saved, addrs))
        assertFalse(SpokenNotifications.isSonyAudioDevice(AudioDeviceInfo.TYPE_BLUETOOTH_A2DP, "JBL Flip", "99:88:77:66:55:44", saved, addrs))
        assertFalse(SpokenNotifications.isSonyAudioDevice(AudioDeviceInfo.TYPE_BUILTIN_SPEAKER, "WF-1000XM6", "AA:BB:CC:DD:EE:01", saved, addrs))
    }
}
