@file:androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
package app.media.engine

import android.content.Context
import androidx.compose.runtime.*
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.transformer.Composition
import androidx.media3.transformer.CompositionPlayer

/**
 * Plays a project with one player per picture track, which the editor stacks as layers. Media3 1.11 can also combine the tracks in one player,
 * but in every setting tried that preview froze at the first change of clip. Exporting does combine them, and works.
 */
class Preview(private val ctx: Context, private val failed: () -> Unit) {
    /** Bottom track first. It also plays the sounds and keeps the time. */
    var players by mutableStateOf<List<CompositionPlayer>>(emptyList()); private set
    var playing by mutableStateOf(false); private set
    val at get() = players.firstOrNull()?.currentPosition ?: 0L
    val settled get() = players.none { it.playbackState == Player.STATE_BUFFERING }

    /** While the content is replaced, a slow decoder of the old content may report that it was closed too late. The player never recovers from that, so it is then exchanged for a new one. */
    private var swapping = false; private var spoilt = false

    private fun make(first: Boolean) = CompositionPlayer.Builder(ctx).experimentalSetEnableReplayableCache(true).setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MOVIE).build(), first).build().also { p ->
        p.addListener(object : Player.Listener {
            override fun onPlayWhenReadyChanged(on: Boolean, reason: Int) { if (!on && (reason == Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_FOCUS_LOSS || reason == Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_BECOMING_NOISY)) pause() }
            override fun onPlayerError(e: PlaybackException) { if (p !in players) return; if (swapping) { spoilt = true; return }; android.util.Log.e("Media", "project player", e); pause(); failed() }
        })
    }

    fun load(c: List<Composition>, ms: Long) {
        val now = players
        if (now.size != c.size) { players = now.take(c.size) + List((c.size - now.size).coerceAtLeast(0)) { make(now.isEmpty() && it == 0) }; now.drop(c.size).forEach { it.release() } }
        players.forEachIndexed { i, old ->
            swapping = true; spoilt = false; try { old.setComposition(c[i], ms) } finally { swapping = false }
            val p = if (!spoilt) old else make(i == 0).also { n -> players = players.toMutableList().apply { this[i] = n }; old.release(); n.setComposition(c[i], ms) }
            if (p.playbackState == Player.STATE_IDLE) p.prepare(); if (playing) p.play()
        }
    }
    fun seek(ms: Long) = players.forEach { it.seekTo(ms) }
    fun redraw() = players.forEach { runCatching { it.experimentalRedrawLastFrame() } }
    fun scrub(on: Boolean) = players.forEach { runCatching { it.isScrubbingModeEnabled = on } }
    fun play() { if (players.isEmpty()) return; players.forEach { if (it.playbackState == Player.STATE_IDLE) it.prepare(); it.play() }; playing = true }
    fun pause() { playing = false; players.forEach { it.pause() } }
    fun release() { playing = false; val l = players; players = emptyList(); l.forEach { it.release() } }

    /** Call often while playing: a track that is ahead waits for the others, and the end stops them all. */
    fun sync() {
        if (!playing || players.isEmpty()) return
        if (players[0].playbackState == Player.STATE_ENDED) { pause(); return }
        val l = players.filter { it.playbackState != Player.STATE_ENDED }; if (l.size < 2) { l.forEach { if (!it.playWhenReady) it.play() }; return }
        val last = l.minOf { it.currentPosition }; val loading = l.any { it.playbackState == Player.STATE_BUFFERING }
        for (p in l) { val hold = p.playbackState != Player.STATE_BUFFERING && (loading || p.currentPosition - last > if (p.playWhenReady) 80 else 25); if (hold && p.playWhenReady) p.pause() else if (!hold && !p.playWhenReady) p.play() }
    }
}
