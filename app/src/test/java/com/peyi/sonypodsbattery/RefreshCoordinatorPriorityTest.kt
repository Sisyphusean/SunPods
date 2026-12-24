package com.peyi.sonypodsbattery

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class RefreshCoordinatorPriorityTest {
    private data class FakeCommand(
        val id: String,
        override val kind: CommandKind,
        override val priority: CommandPriority,
        val completion: CompletableDeferred<String>? = null
    ) : PrioritizedCommand

    private fun refresh(id: String, automatic: Boolean = false, postInteraction: Boolean = false) =
        FakeCommand(id, CommandKind.REFRESH, refreshCommandPriority(automatic, postInteraction))

    private fun setMode(id: String, completion: CompletableDeferred<String> = CompletableDeferred()) =
        FakeCommand(id, CommandKind.SET_MODE, CommandPriority.INTERACTIVE, completion)

    private fun ambient(id: String) =
        FakeCommand(id, CommandKind.SET_AMBIENT_LEVEL, CommandPriority.INTERACTIVE)

    private fun custom(id: String, label: String, interactive: Boolean = true) =
        FakeCommand(id, CommandKind.CUSTOM, customCommandPriority(label, interactive))

    private fun reconnect(id: String) =
        FakeCommand(id, CommandKind.RECONNECT, CommandPriority.BACKGROUND)

    @Test fun `interactive SetMode and Custom jump ahead of automatic Refresh and Read settings`() {
        val pending = mutableListOf(
            refresh("auto-refresh", automatic = true),
            custom("read-settings", label = "Read settings"),
            reconnect("reconnect"),
            setMode("mode-anc"),
            custom("eq-write", label = "EQ")
        )

        val first = pickNextCommand(pending)!!
        assertEquals("mode-anc", first.selected.id)
        assertTrue(first.superseded.isEmpty())

        val second = pickNextCommand(pending)!!
        assertEquals("eq-write", second.selected.id)
        assertTrue(second.superseded.isEmpty())

        val third = pickNextCommand(pending)!!
        assertEquals("auto-refresh", third.selected.id)

        val fourth = pickNextCommand(pending)!!
        assertEquals("read-settings", fourth.selected.id)

        val fifth = pickNextCommand(pending)!!
        assertEquals("reconnect", fifth.selected.id)

        assertNull(pickNextCommand(pending))
    }

    @Test fun `manual refresh beats background work but yields to interactive commands`() {
        val pending = mutableListOf(
            refresh("auto-refresh", automatic = true),
            refresh("post-refresh", automatic = true, postInteraction = true),
            custom("read-settings-lower", label = "read settings"),
            refresh("manual-refresh", automatic = false),
            ambient("ambient-12")
        )

        val first = pickNextCommand(pending)!!
        assertEquals("ambient-12", first.selected.id)

        val second = pickNextCommand(pending)!!
        assertEquals("manual-refresh", second.selected.id)
        assertEquals(listOf("auto-refresh", "post-refresh"), second.superseded.map { it.id })

        val third = pickNextCommand(pending)!!
        assertEquals("read-settings-lower", third.selected.id)
    }

    @Test fun `consecutive SetMode commands coalesce to latest and complete superseded waiters`() {
        val ncDone = CompletableDeferred<String>()
        val offDone = CompletableDeferred<String>()
        val ambientDone = CompletableDeferred<String>()
        val pending = mutableListOf(
            refresh("auto-refresh", automatic = true),
            setMode("nc", ncDone),
            refresh("post-refresh", automatic = true, postInteraction = true),
            setMode("off", offDone),
            setMode("ambient", ambientDone)
        )

        val batch = pickNextCommand(pending)!!
        assertEquals("ambient", batch.selected.id)
        assertEquals(listOf("nc", "off"), batch.superseded.map { it.id })

        val finalState = "Switched to Ambient Sound"
        batch.selected.completion?.complete(finalState)
        batch.superseded.forEach { it.completion?.complete(finalState) }

        assertTrue(ncDone.isCompleted)
        assertTrue(offDone.isCompleted)
        assertTrue(ambientDone.isCompleted)
        assertEquals(finalState, runBlocking { ncDone.await() })
        assertEquals(finalState, runBlocking { offDone.await() })
        assertEquals(finalState, runBlocking { ambientDone.await() })
        assertEquals(listOf("auto-refresh", "post-refresh"), pending.map { it.id })
    }

    @Test fun `SetMode coalescing stops at a different interactive command to keep order`() {
        val pending = mutableListOf(
            setMode("mode-1"),
            setMode("mode-2"),
            ambient("ambient-10"),
            setMode("mode-3")
        )

        val first = pickNextCommand(pending)!!
        assertEquals("mode-2", first.selected.id)
        assertEquals(listOf("mode-1"), first.superseded.map { it.id })

        val second = pickNextCommand(pending)!!
        assertEquals("ambient-10", second.selected.id)

        val third = pickNextCommand(pending)!!
        assertEquals("mode-3", third.selected.id)
    }

    @Test fun `SetAmbientLevel commands coalesce to latest across interleaved background items`() {
        val pending = mutableListOf(
            refresh("auto-refresh", automatic = true),
            ambient("lvl-5"),
            custom("read-settings", label = "Read settings"),
            ambient("lvl-10"),
            ambient("lvl-15")
        )

        val first = pickNextCommand(pending)!!
        assertEquals("lvl-15", first.selected.id)
        assertEquals(listOf("lvl-5", "lvl-10"), first.superseded.map { it.id })
        assertEquals(listOf("auto-refresh", "read-settings"), pending.map { it.id })
    }

    @Test fun `multiple queued Refresh commands coalesce into one batch`() {
        val pending = mutableListOf(
            refresh("r1", automatic = true),
            reconnect("rec"),
            refresh("r2", automatic = false),
            refresh("r3", automatic = true, postInteraction = true)
        )

        val first = pickNextCommand(pending)!!
        assertEquals("r2", first.selected.id)
        assertEquals(listOf("r1", "r3"), first.superseded.map { it.id })
        assertEquals(listOf("rec"), pending.map { it.id })
    }
}
