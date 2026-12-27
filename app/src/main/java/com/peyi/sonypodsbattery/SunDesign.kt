package com.peyi.sonypodsbattery

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.animation.togetherWith
import androidx.compose.animation.core.VisibilityThreshold

/*
 * SunPods' visual language: each row leads with a small tonal icon tile in the theme's colours,
 * rows carry a title and their value, never a paragraph, and anything secondary lives one tap
 * deeper on its own page.
 */

internal val TileSize: Dp = 38.dp

/**
 * Material 3 Expressive's "cookie": a circle with soft scallops. Gives the icons some character
 * while staying inside Material's own shape library.
 */
internal class CookieShape(private val scallops: Int = 9, private val depth: Float = 0.07f) : androidx.compose.ui.graphics.Shape {
    override fun createOutline(
        size: androidx.compose.ui.geometry.Size,
        layoutDirection: androidx.compose.ui.unit.LayoutDirection,
        density: androidx.compose.ui.unit.Density
    ): androidx.compose.ui.graphics.Outline {
        val cx = size.width / 2f
        val cy = size.height / 2f
        val r = minOf(cx, cy) / (1f + depth)
        val path = androidx.compose.ui.graphics.Path()
        val steps = 180
        for (i in 0..steps) {
            val t = (i.toFloat() / steps) * (2 * Math.PI).toFloat()
            val rr = r * (1f + depth * kotlin.math.cos(scallops * t))
            val x = cx + rr * kotlin.math.cos(t)
            val y = cy + rr * kotlin.math.sin(t)
            if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
        }
        path.close()
        return androidx.compose.ui.graphics.Outline.Generic(path)
    }
}

internal val IconShape = CookieShape()

/**
 * A settings icon, Material You: the glyph in the theme's on-container colour on its tonal
 * container, so every icon follows the wallpaper (or SunPods' own palette). Dimmed when the
 * setting can't be used.
 */
@Composable
internal fun IconTile(icon: ImageVector, enabled: Boolean = true, modifier: Modifier = Modifier) {
    val scheme = MaterialTheme.colorScheme
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .size(TileSize)
            .background(if (enabled) scheme.secondaryContainer else scheme.surfaceContainerHighest, IconShape)
    ) {
        Icon(icon, contentDescription = null, tint = if (enabled) scheme.onSecondaryContainer else scheme.onSurfaceVariant, modifier = Modifier.size(20.dp))
    }
}

/*
 * Motion. One rule: nothing animates just because a screen appeared. Numbers you came to read are
 * there at once; motion is kept for change (a new reading, a mode you picked, a section opening)
 * so it tells you what just happened instead of making you wait.
 */
internal object Motion {
    /** Material 3 emphasized decelerate: things arriving. */
    val Arrive = androidx.compose.animation.core.CubicBezierEasing(0.05f, 0.7f, 0.1f, 1f)
    /** Material 3 emphasized accelerate: things leaving. */
    val Leave = androidx.compose.animation.core.CubicBezierEasing(0.3f, 0f, 0.8f, 0.15f)
}

/** A section opening under the control that revealed it: unfolds from its top edge, then its content fades up. */
internal fun revealIn(): androidx.compose.animation.EnterTransition =
    androidx.compose.animation.expandVertically(
        androidx.compose.animation.core.spring(
            dampingRatio = 1f,
            stiffness = androidx.compose.animation.core.Spring.StiffnessMediumLow,
            visibilityThreshold = androidx.compose.ui.unit.IntSize.VisibilityThreshold
        ),
        expandFrom = Alignment.Top
    ) + androidx.compose.animation.fadeIn(androidx.compose.animation.core.tween(220, delayMillis = 60))

/** The reverse of [revealIn]: content fades first, then the space folds up into the control above. */
internal fun revealOut(): androidx.compose.animation.ExitTransition =
    androidx.compose.animation.fadeOut(androidx.compose.animation.core.tween(90)) +
        androidx.compose.animation.shrinkVertically(
            androidx.compose.animation.core.tween(220, easing = Motion.Leave),
            shrinkTowards = Alignment.Top
        )

/** One state of a sheet or card giving way to the next: fade through, with the container resizing smoothly. */
internal fun <S> androidx.compose.animation.AnimatedContentTransitionScope<S>.fadeThrough(): androidx.compose.animation.ContentTransform =
    (androidx.compose.animation.fadeIn(androidx.compose.animation.core.tween(210, delayMillis = 90)) +
        androidx.compose.animation.scaleIn(androidx.compose.animation.core.tween(210, delayMillis = 90, easing = Motion.Arrive), initialScale = 0.96f))
        .togetherWith(androidx.compose.animation.fadeOut(androidx.compose.animation.core.tween(90)))
        .using(androidx.compose.animation.SizeTransform(clip = false) { _, _ ->
            androidx.compose.animation.core.spring(
                stiffness = androidx.compose.animation.core.Spring.StiffnessMediumLow,
                visibilityThreshold = androidx.compose.ui.unit.IntSize.VisibilityThreshold
            )
        })

/** Haptics that match what happened, using the platform's own patterns where the phone has them. */
internal enum class Buzz { TICK, ON, OFF, CONFIRM, REJECT }

@Composable
internal fun rememberBuzz(): (Buzz) -> Unit {
    val view = androidx.compose.ui.platform.LocalView.current
    return androidx.compose.runtime.remember(view) {
        { b: Buzz ->
            val sdk = android.os.Build.VERSION.SDK_INT
            val c = when (b) {
                Buzz.TICK -> if (sdk >= 34) android.view.HapticFeedbackConstants.SEGMENT_TICK else android.view.HapticFeedbackConstants.CLOCK_TICK
                Buzz.ON -> if (sdk >= 34) android.view.HapticFeedbackConstants.TOGGLE_ON else android.view.HapticFeedbackConstants.CLOCK_TICK
                Buzz.OFF -> if (sdk >= 34) android.view.HapticFeedbackConstants.TOGGLE_OFF else android.view.HapticFeedbackConstants.CLOCK_TICK
                Buzz.CONFIRM -> if (sdk >= 30) android.view.HapticFeedbackConstants.CONFIRM else android.view.HapticFeedbackConstants.CONTEXT_CLICK
                Buzz.REJECT -> if (sdk >= 30) android.view.HapticFeedbackConstants.REJECT else android.view.HapticFeedbackConstants.LONG_PRESS
            }
            view.performHapticFeedback(c)
        }
    }
}

/** The earbud and case pictures in the colour of the user's own earbuds (Sony's colour codes). */
internal data class BudArt(
    val left: Int, val right: Int, val case: Int, val pair: Int, val hero3d: String,
    /** Setup clips: the case button held until the light flashes blue, and the case opening. */
    val pairClip: Int, val openClip: Int,
    val model: EarbudModel = EarbudModel.WF_1000XM5,
    /** Optional override for the 3D hero directory when a beta-preview model temporarily reuses another model's hero. */
    val heroDevice: String? = null,
) {
    /** The 3D hero's model: "xm5", "c710n", ... */
    val device: String get() = heroDevice ?: model.id

    /** The picture for one battery: headphones use their one still for MAIN. */
    fun image(part: BatteryPart): Int = when (part) { BatteryPart.RIGHT -> right; BatteryPart.CASE -> case; else -> left }
}

/**
 * The pictures for these earbuds, from their model and the colour code they report (Sony's
 * ModelColor; the "-I" codes 0x11 to 0x1e are the same colours). Unknown colours show black.
 *  WF-1000XM5: 0x01 Black, 0x03 Platinum Silver, 0x06 Smoky Pink.
 *  WF-1000XM4: 0x01 Black, 0x03 Platinum Silver.
 *  WF-C710N: 0x01 Black, 0x02 White, 0x05 Glass Blue, 0x06 Pink.
 */
internal fun budArt(colorCode: Int?, model: EarbudModel = EarbudModel.active): BudArt {
    val c = colorCode?.let { if (it in 0x11..0x1e) it - 0x10 else it }
    return when (model) {
        EarbudModel.WF_C710N -> c710nArt(c)
        EarbudModel.WF_C700N -> wfC700nArt(c)
        EarbudModel.WF_C510 -> wfC510Art(c)
        EarbudModel.LINKBUDS_CLIP -> linkbudsClipArt(c)
        EarbudModel.LINKBUDS_S -> linkbudsSArt(c)
        EarbudModel.WF_L900 -> wfL900Art(c)
        EarbudModel.WF_1000XM6 -> wf1000xm6Art(c)
        EarbudModel.WH_1000XM5 -> wh1000xm5Art(c)
        EarbudModel.WH_1000XM6 -> wh1000xm6Art(c)
        EarbudModel.WH_1000XM4C -> wh1000xm4cArt(c)
        EarbudModel.WH_1000XM4 -> wh1000xm4Art(c)
        EarbudModel.WI_1000XM2 -> wi1000xm2Art(c)
        EarbudModel.WH_ULT900N -> whUlt900nArt(c)
        EarbudModel.WH_CH720N -> whCh720nArt(c)
        EarbudModel.WH_H910N -> whH910nArt(c)
        EarbudModel.WF_1000XM4 -> wf1000xm4Art(c)
        EarbudModel.WF_1000XM5 -> when (c) {
            0x03 -> BudArt(R.drawable.bud_left_silver, R.drawable.bud_right_silver, R.drawable.bud_case_silver, R.drawable.buds_pair_silver, "silver", R.raw.anim_pair_silver, R.raw.anim_open)
            0x06 -> BudArt(R.drawable.bud_left_pink, R.drawable.bud_right_pink, R.drawable.bud_case_pink, R.drawable.buds_pair_pink, "pink", R.raw.anim_pair_pink, R.raw.anim_open)
            else -> BudArt(R.drawable.bud_left, R.drawable.bud_right, R.drawable.bud_case, R.drawable.buds_pair, "black", R.raw.anim_pair, R.raw.anim_open)
        }
    }
}

internal fun budArt(settings: DeviceSettings, activeModel: EarbudModel? = null): BudArt {
    val resolved = activeModel ?: EarbudModel.fromName(settings.modelName) ?: EarbudModel.active
    return budArt(settings.colorCode, resolved)
}

/** WF-C710N finishes; the 3D hero names them black, white, blue and pink. */
private fun c710nArt(c: Int?): BudArt = when (c) {
    0x02 -> BudArt(R.drawable.c710n_bud_left_white, R.drawable.c710n_bud_right_white, R.drawable.c710n_bud_case_white, R.drawable.c710n_buds_pair_white, "white", R.raw.c710n_anim_pair_black, R.raw.c710n_anim_open_black, model = EarbudModel.WF_C710N)
    0x05 -> BudArt(R.drawable.c710n_bud_left_blue, R.drawable.c710n_bud_right_blue, R.drawable.c710n_bud_case_blue, R.drawable.c710n_buds_pair_blue, "blue", R.raw.c710n_anim_pair_black, R.raw.c710n_anim_open_black, model = EarbudModel.WF_C710N)
    0x06 -> BudArt(R.drawable.c710n_bud_left_pink, R.drawable.c710n_bud_right_pink, R.drawable.c710n_bud_case_pink, R.drawable.c710n_buds_pair_pink, "pink", R.raw.c710n_anim_pair_black, R.raw.c710n_anim_open_black, model = EarbudModel.WF_C710N)
    else -> BudArt(R.drawable.c710n_bud_left_black, R.drawable.c710n_bud_right_black, R.drawable.c710n_bud_case_black, R.drawable.c710n_buds_pair_black, "black", R.raw.c710n_anim_pair_black, R.raw.c710n_anim_open_black, model = EarbudModel.WF_C710N)
}

/** WH-1000XM5 finishes; the 3D hero names them black, silver, blue and pink. Stills: side (the battery picture), front, case. */
private fun wh1000xm5Art(c: Int?): BudArt = when (c) {
    0x03 -> BudArt(R.drawable.wh1000xm5_side_silver, R.drawable.wh1000xm5_front_silver, R.drawable.wh1000xm5_case_silver, R.drawable.wh1000xm5_pair_silver, "silver", R.raw.wh1000xm5_anim_pair_black, R.raw.wh1000xm5_anim_open_black, model = EarbudModel.WH_1000XM5)
    0x05 -> BudArt(R.drawable.wh1000xm5_side_blue, R.drawable.wh1000xm5_front_blue, R.drawable.wh1000xm5_case_blue, R.drawable.wh1000xm5_pair_blue, "blue", R.raw.wh1000xm5_anim_pair_black, R.raw.wh1000xm5_anim_open_black, model = EarbudModel.WH_1000XM5)
    0x06 -> BudArt(R.drawable.wh1000xm5_side_pink, R.drawable.wh1000xm5_front_pink, R.drawable.wh1000xm5_case_pink, R.drawable.wh1000xm5_pair_pink, "pink", R.raw.wh1000xm5_anim_pair_black, R.raw.wh1000xm5_anim_open_black, model = EarbudModel.WH_1000XM5)
    else -> BudArt(R.drawable.wh1000xm5_side_black, R.drawable.wh1000xm5_front_black, R.drawable.wh1000xm5_case_black, R.drawable.wh1000xm5_pair_black, "black", R.raw.wh1000xm5_anim_pair_black, R.raw.wh1000xm5_anim_open_black, model = EarbudModel.WH_1000XM5)
}

/** WF-1000XM4 finishes: black and Platinum Silver. */
private fun wf1000xm4Art(c: Int?): BudArt = when (c) {
    0x03 -> BudArt(R.drawable.wf1000xm4_bud_left_silver, R.drawable.wf1000xm4_bud_right_silver, R.drawable.wf1000xm4_bud_case_silver, R.drawable.wf1000xm4_buds_pair_silver, "silver", R.raw.wf1000xm4_anim_pair_black, R.raw.wf1000xm4_anim_open_black, model = EarbudModel.WF_1000XM4)
    else -> BudArt(R.drawable.wf1000xm4_bud_left_black, R.drawable.wf1000xm4_bud_right_black, R.drawable.wf1000xm4_bud_case_black, R.drawable.wf1000xm4_buds_pair_black, "black", R.raw.wf1000xm4_anim_pair_black, R.raw.wf1000xm4_anim_open_black, model = EarbudModel.WF_1000XM4)
}

/** WF-1000XM6 finishes: matte Black and Platinum Silver. */
private fun wf1000xm6Art(c: Int?): BudArt = when (c) {
    0x03 -> BudArt(R.drawable.wf1000xm6_bud_left_silver, R.drawable.wf1000xm6_bud_right_silver, R.drawable.wf1000xm6_bud_case_silver, R.drawable.wf1000xm6_buds_pair_silver, "silver", R.raw.wf1000xm6_anim_pair_black, R.raw.wf1000xm6_anim_open_black, model = EarbudModel.WF_1000XM6)
    else -> BudArt(R.drawable.wf1000xm6_bud_left_black, R.drawable.wf1000xm6_bud_right_black, R.drawable.wf1000xm6_bud_case_black, R.drawable.wf1000xm6_buds_pair_black, "black", R.raw.wf1000xm6_anim_pair_black, R.raw.wf1000xm6_anim_open_black, model = EarbudModel.WF_1000XM6)
}

/**
 * WH-1000XM6 finishes; the 3D hero supports black, silver, blue and pink (following WH-1000XM5
 * codes 0x01, 0x03, 0x05 and 0x06; docs/protocol/wh1000xm6_profile.md section 9).
 */
private fun wh1000xm6Art(c: Int?): BudArt = when (c) {
    0x03 -> BudArt(R.drawable.wh1000xm6_side_silver, R.drawable.wh1000xm6_front_silver, R.drawable.wh1000xm6_case_silver, R.drawable.wh1000xm6_pair_silver, "silver", R.raw.wh1000xm6_anim_pair_black, R.raw.wh1000xm6_anim_open_black, model = EarbudModel.WH_1000XM6)
    0x05 -> BudArt(R.drawable.wh1000xm6_side_blue, R.drawable.wh1000xm6_front_blue, R.drawable.wh1000xm6_case_blue, R.drawable.wh1000xm6_pair_blue, "blue", R.raw.wh1000xm6_anim_pair_black, R.raw.wh1000xm6_anim_open_black, model = EarbudModel.WH_1000XM6)
    0x06 -> BudArt(R.drawable.wh1000xm6_side_pink, R.drawable.wh1000xm6_front_pink, R.drawable.wh1000xm6_case_pink, R.drawable.wh1000xm6_pair_pink, "pink", R.raw.wh1000xm6_anim_pair_black, R.raw.wh1000xm6_anim_open_black, model = EarbudModel.WH_1000XM6)
    else -> BudArt(R.drawable.wh1000xm6_side_black, R.drawable.wh1000xm6_front_black, R.drawable.wh1000xm6_case_black, R.drawable.wh1000xm6_pair_black, "black", R.raw.wh1000xm6_anim_pair_black, R.raw.wh1000xm6_anim_open_black, model = EarbudModel.WH_1000XM6)
}

/** WH-1000XM4 finishes: Black, Platinum Silver, Midnight Blue and Silent White (Sony's codes are a guess until a pair reports them). */
private fun wh1000xm4Art(c: Int?): BudArt = when (c) {
    0x03 -> BudArt(R.drawable.wh1000xm4_side_silver, R.drawable.wh1000xm4_front_silver, R.drawable.wh1000xm4_case_silver, R.drawable.wh1000xm4_pair_silver, "silver", R.raw.wh1000xm4_anim_pair_black, R.raw.wh1000xm4_anim_open_black, model = EarbudModel.WH_1000XM4)
    0x05 -> BudArt(R.drawable.wh1000xm4_side_blue, R.drawable.wh1000xm4_front_blue, R.drawable.wh1000xm4_case_blue, R.drawable.wh1000xm4_pair_blue, "blue", R.raw.wh1000xm4_anim_pair_black, R.raw.wh1000xm4_anim_open_black, model = EarbudModel.WH_1000XM4)
    0x02 -> BudArt(R.drawable.wh1000xm4_side_white, R.drawable.wh1000xm4_front_white, R.drawable.wh1000xm4_case_white, R.drawable.wh1000xm4_pair_white, "white", R.raw.wh1000xm4_anim_pair_black, R.raw.wh1000xm4_anim_open_black, model = EarbudModel.WH_1000XM4)
    else -> BudArt(R.drawable.wh1000xm4_side_black, R.drawable.wh1000xm4_front_black, R.drawable.wh1000xm4_case_black, R.drawable.wh1000xm4_pair_black, "black", R.raw.wh1000xm4_anim_pair_black, R.raw.wh1000xm4_anim_open_black, model = EarbudModel.WH_1000XM4)
}

/** LinkBuds Clip finishes: Black (0x01), Green (0x08), Greige (0x09/0x0b), Lavender (0x0e/0x06). */
private fun linkbudsClipArt(c: Int?): BudArt = when (c) {
    0x08 -> BudArt(R.drawable.linkbuds_clip_bud_left_green, R.drawable.linkbuds_clip_bud_right_green, R.drawable.linkbuds_clip_bud_case_green, R.drawable.linkbuds_clip_buds_pair_green, "green", R.raw.linkbuds_clip_anim_pair_black, R.raw.linkbuds_clip_anim_open_black, model = EarbudModel.LINKBUDS_CLIP)
    0x09, 0x0b -> BudArt(R.drawable.linkbuds_clip_bud_left_greige, R.drawable.linkbuds_clip_bud_right_greige, R.drawable.linkbuds_clip_bud_case_greige, R.drawable.linkbuds_clip_buds_pair_greige, "greige", R.raw.linkbuds_clip_anim_pair_black, R.raw.linkbuds_clip_anim_open_black, model = EarbudModel.LINKBUDS_CLIP)
    0x0e, 0x06 -> BudArt(R.drawable.linkbuds_clip_bud_left_lavender, R.drawable.linkbuds_clip_bud_right_lavender, R.drawable.linkbuds_clip_bud_case_lavender, R.drawable.linkbuds_clip_buds_pair_lavender, "lavender", R.raw.linkbuds_clip_anim_pair_black, R.raw.linkbuds_clip_anim_open_black, model = EarbudModel.LINKBUDS_CLIP)
    else -> BudArt(R.drawable.linkbuds_clip_bud_left_black, R.drawable.linkbuds_clip_bud_right_black, R.drawable.linkbuds_clip_bud_case_black, R.drawable.linkbuds_clip_buds_pair_black, "black", R.raw.linkbuds_clip_anim_pair_black, R.raw.linkbuds_clip_anim_open_black, model = EarbudModel.LINKBUDS_CLIP)
}

/** LinkBuds S finishes: Black (0x01), White (0x02), Ecru (0x0b), Earth Blue (0x05), Violet (0x0e). */
private fun linkbudsSArt(c: Int?): BudArt = when (c) {
    0x02 -> BudArt(R.drawable.linkbuds_s_bud_left_white, R.drawable.linkbuds_s_bud_right_white, R.drawable.linkbuds_s_bud_case_white, R.drawable.linkbuds_s_buds_pair_white, "white", R.raw.linkbuds_s_anim_pair_black, R.raw.linkbuds_s_anim_open_black, model = EarbudModel.LINKBUDS_S)
    0x0b -> BudArt(R.drawable.linkbuds_s_bud_left_ecru, R.drawable.linkbuds_s_bud_right_ecru, R.drawable.linkbuds_s_bud_case_ecru, R.drawable.linkbuds_s_buds_pair_ecru, "ecru", R.raw.linkbuds_s_anim_pair_black, R.raw.linkbuds_s_anim_open_black, model = EarbudModel.LINKBUDS_S)
    0x05 -> BudArt(R.drawable.linkbuds_s_bud_left_blue, R.drawable.linkbuds_s_bud_right_blue, R.drawable.linkbuds_s_bud_case_blue, R.drawable.linkbuds_s_buds_pair_blue, "blue", R.raw.linkbuds_s_anim_pair_black, R.raw.linkbuds_s_anim_open_black, model = EarbudModel.LINKBUDS_S)
    0x0e -> BudArt(R.drawable.linkbuds_s_bud_left_violet, R.drawable.linkbuds_s_bud_right_violet, R.drawable.linkbuds_s_bud_case_violet, R.drawable.linkbuds_s_buds_pair_violet, "violet", R.raw.linkbuds_s_anim_pair_black, R.raw.linkbuds_s_anim_open_black, model = EarbudModel.LINKBUDS_S)
    else -> BudArt(R.drawable.linkbuds_s_bud_left_black, R.drawable.linkbuds_s_bud_right_black, R.drawable.linkbuds_s_bud_case_black, R.drawable.linkbuds_s_buds_pair_black, "black", R.raw.linkbuds_s_anim_pair_black, R.raw.linkbuds_s_anim_open_black, model = EarbudModel.LINKBUDS_S)
}

/** WH-1000XM4C finishes: Black (0x01), Platinum Silver (0x03), Lavender (0x0e). */
private fun wh1000xm4cArt(c: Int?): BudArt = when (c) {
    0x03 -> BudArt(R.drawable.wh1000xm4c_side_silver, R.drawable.wh1000xm4c_front_silver, R.drawable.wh1000xm4c_case_silver, R.drawable.wh1000xm4c_pair_silver, "silver", R.raw.wh1000xm4c_anim_pair_black, R.raw.wh1000xm4c_anim_open_black, model = EarbudModel.WH_1000XM4C)
    0x0e -> BudArt(R.drawable.wh1000xm4c_side_lavender, R.drawable.wh1000xm4c_front_lavender, R.drawable.wh1000xm4c_case_lavender, R.drawable.wh1000xm4c_pair_lavender, "lavender", R.raw.wh1000xm4c_anim_pair_black, R.raw.wh1000xm4c_anim_open_black, model = EarbudModel.WH_1000XM4C)
    else -> BudArt(R.drawable.wh1000xm4c_side_black, R.drawable.wh1000xm4c_front_black, R.drawable.wh1000xm4c_case_black, R.drawable.wh1000xm4c_pair_black, "black", R.raw.wh1000xm4c_anim_pair_black, R.raw.wh1000xm4c_anim_open_black, model = EarbudModel.WH_1000XM4C)
}

/** WF-C510 finishes: Black (0x01), White (0x02), Blue (0x05), Yellow (0x07). */
private fun wfC510Art(c: Int?): BudArt = when (c) {
    0x02 -> BudArt(R.drawable.wf_c510_bud_left_white, R.drawable.wf_c510_bud_right_white, R.drawable.wf_c510_bud_case_white, R.drawable.wf_c510_buds_pair_white, "white", R.raw.wf_c510_anim_pair_black, R.raw.wf_c510_anim_open_black, model = EarbudModel.WF_C510)
    0x05 -> BudArt(R.drawable.wf_c510_bud_left_blue, R.drawable.wf_c510_bud_right_blue, R.drawable.wf_c510_bud_case_blue, R.drawable.wf_c510_buds_pair_blue, "blue", R.raw.wf_c510_anim_pair_black, R.raw.wf_c510_anim_open_black, model = EarbudModel.WF_C510)
    0x07 -> BudArt(R.drawable.wf_c510_bud_left_yellow, R.drawable.wf_c510_bud_right_yellow, R.drawable.wf_c510_bud_case_yellow, R.drawable.wf_c510_buds_pair_yellow, "yellow", R.raw.wf_c510_anim_pair_black, R.raw.wf_c510_anim_open_black, model = EarbudModel.WF_C510)
    else -> BudArt(R.drawable.wf_c510_bud_left_black, R.drawable.wf_c510_bud_right_black, R.drawable.wf_c510_bud_case_black, R.drawable.wf_c510_buds_pair_black, "black", R.raw.wf_c510_anim_pair_black, R.raw.wf_c510_anim_open_black, model = EarbudModel.WF_C510)
}

/** WF-C700N finishes: Black (0x01), White (0x02), Lavender (0x0e), Sage Green (0x08). */
private fun wfC700nArt(c: Int?): BudArt = when (c) {
    0x02 -> BudArt(R.drawable.wf_c700n_bud_left_white, R.drawable.wf_c700n_bud_right_white, R.drawable.wf_c700n_bud_case_white, R.drawable.wf_c700n_buds_pair_white, "white", R.raw.wf_c700n_anim_pair_black, R.raw.wf_c700n_anim_open_black, model = EarbudModel.WF_C700N)
    0x0e -> BudArt(R.drawable.wf_c700n_bud_left_lavender, R.drawable.wf_c700n_bud_right_lavender, R.drawable.wf_c700n_bud_case_lavender, R.drawable.wf_c700n_buds_pair_lavender, "lavender", R.raw.wf_c700n_anim_pair_black, R.raw.wf_c700n_anim_open_black, model = EarbudModel.WF_C700N)
    0x08 -> BudArt(R.drawable.wf_c700n_bud_left_sage, R.drawable.wf_c700n_bud_right_sage, R.drawable.wf_c700n_bud_case_sage, R.drawable.wf_c700n_buds_pair_sage, "sage", R.raw.wf_c700n_anim_pair_black, R.raw.wf_c700n_anim_open_black, model = EarbudModel.WF_C700N)
    else -> BudArt(R.drawable.wf_c700n_bud_left_black, R.drawable.wf_c700n_bud_right_black, R.drawable.wf_c700n_bud_case_black, R.drawable.wf_c700n_buds_pair_black, "black", R.raw.wf_c700n_anim_pair_black, R.raw.wf_c700n_anim_open_black, model = EarbudModel.WF_C700N)
}

/** LinkBuds (WF-L900) finishes: Gray (0x09), White (0x02). */
private fun wfL900Art(c: Int?): BudArt = when (c) {
    0x02 -> BudArt(R.drawable.wf_l900_bud_left_white, R.drawable.wf_l900_bud_right_white, R.drawable.wf_l900_bud_case_white, R.drawable.wf_l900_buds_pair_white, "white", R.raw.wf_l900_anim_pair_gray, R.raw.wf_l900_anim_open_gray, model = EarbudModel.WF_L900)
    else -> BudArt(R.drawable.wf_l900_bud_left_gray, R.drawable.wf_l900_bud_right_gray, R.drawable.wf_l900_bud_case_gray, R.drawable.wf_l900_buds_pair_gray, "gray", R.raw.wf_l900_anim_pair_gray, R.raw.wf_l900_anim_open_gray, model = EarbudModel.WF_L900)
}

/** ULT WEAR (WH-ULT900N) finishes: Black (0x01), Off White (0x0b/0x02), Forest Gray (0x08/0x09). */
private fun whUlt900nArt(c: Int?): BudArt = when (c) {
    0x0b, 0x02 -> BudArt(R.drawable.wh_ult900n_side_off_white, R.drawable.wh_ult900n_front_off_white, R.drawable.wh_ult900n_case_off_white, R.drawable.wh_ult900n_pair_off_white, "off_white", R.raw.wh_ult900n_anim_pair_black, R.raw.wh_ult900n_anim_open_black, model = EarbudModel.WH_ULT900N)
    0x08, 0x09 -> BudArt(R.drawable.wh_ult900n_side_forest_gray, R.drawable.wh_ult900n_front_forest_gray, R.drawable.wh_ult900n_case_forest_gray, R.drawable.wh_ult900n_pair_forest_gray, "forest_gray", R.raw.wh_ult900n_anim_pair_black, R.raw.wh_ult900n_anim_open_black, model = EarbudModel.WH_ULT900N)
    else -> BudArt(R.drawable.wh_ult900n_side_black, R.drawable.wh_ult900n_front_black, R.drawable.wh_ult900n_case_black, R.drawable.wh_ult900n_pair_black, "black", R.raw.wh_ult900n_anim_pair_black, R.raw.wh_ult900n_anim_open_black, model = EarbudModel.WH_ULT900N)
}

/** WH-CH720N finishes: Black (0x01), White (0x02), Blue (0x05), Pink (0x06). */
private fun whCh720nArt(c: Int?): BudArt = when (c) {
    0x02 -> BudArt(R.drawable.wh_ch720n_side_white, R.drawable.wh_ch720n_front_white, R.drawable.wh_ch720n_case_white, R.drawable.wh_ch720n_pair_white, "white", R.raw.wh_ch720n_anim_pair_black, R.raw.wh_ch720n_anim_open_black, model = EarbudModel.WH_CH720N)
    0x05 -> BudArt(R.drawable.wh_ch720n_side_blue, R.drawable.wh_ch720n_front_blue, R.drawable.wh_ch720n_case_blue, R.drawable.wh_ch720n_pair_blue, "blue", R.raw.wh_ch720n_anim_pair_black, R.raw.wh_ch720n_anim_open_black, model = EarbudModel.WH_CH720N)
    0x06 -> BudArt(R.drawable.wh_ch720n_side_pink, R.drawable.wh_ch720n_front_pink, R.drawable.wh_ch720n_case_pink, R.drawable.wh_ch720n_pair_pink, "pink", R.raw.wh_ch720n_anim_pair_black, R.raw.wh_ch720n_anim_open_black, model = EarbudModel.WH_CH720N)
    else -> BudArt(R.drawable.wh_ch720n_side_black, R.drawable.wh_ch720n_front_black, R.drawable.wh_ch720n_case_black, R.drawable.wh_ch720n_pair_black, "black", R.raw.wh_ch720n_anim_pair_black, R.raw.wh_ch720n_anim_open_black, model = EarbudModel.WH_CH720N)
}

/** WH-H910N finishes: Black (0x01), Red (0x04), Blue (0x05), Green (0x08), Orange (0x0c). */
private fun whH910nArt(c: Int?): BudArt = when (c) {
    0x04 -> BudArt(R.drawable.wh_h910n_side_red, R.drawable.wh_h910n_front_red, R.drawable.wh_h910n_case_red, R.drawable.wh_h910n_pair_red, "red", R.raw.wh_h910n_anim_pair_black, R.raw.wh_h910n_anim_open_black, model = EarbudModel.WH_H910N)
    0x05 -> BudArt(R.drawable.wh_h910n_side_blue, R.drawable.wh_h910n_front_blue, R.drawable.wh_h910n_case_blue, R.drawable.wh_h910n_pair_blue, "blue", R.raw.wh_h910n_anim_pair_black, R.raw.wh_h910n_anim_open_black, model = EarbudModel.WH_H910N)
    0x08 -> BudArt(R.drawable.wh_h910n_side_green, R.drawable.wh_h910n_front_green, R.drawable.wh_h910n_case_green, R.drawable.wh_h910n_pair_green, "green", R.raw.wh_h910n_anim_pair_black, R.raw.wh_h910n_anim_open_black, model = EarbudModel.WH_H910N)
    0x0c -> BudArt(R.drawable.wh_h910n_side_orange, R.drawable.wh_h910n_front_orange, R.drawable.wh_h910n_case_orange, R.drawable.wh_h910n_pair_orange, "orange", R.raw.wh_h910n_anim_pair_black, R.raw.wh_h910n_anim_open_black, model = EarbudModel.WH_H910N)
    else -> BudArt(R.drawable.wh_h910n_side_black, R.drawable.wh_h910n_front_black, R.drawable.wh_h910n_case_black, R.drawable.wh_h910n_pair_black, "black", R.raw.wh_h910n_anim_pair_black, R.raw.wh_h910n_anim_open_black, model = EarbudModel.WH_H910N)
}

/** WI-1000XM2 finishes: Black (0x01), Silver (0x03). */
private fun wi1000xm2Art(c: Int?): BudArt = when (c) {
    0x03 -> BudArt(R.drawable.wi_1000xm2_side_silver, R.drawable.wi_1000xm2_front_silver, R.drawable.wi_1000xm2_case_silver, R.drawable.wi_1000xm2_pair_silver, "silver", R.raw.wi_1000xm2_anim_pair_black, R.raw.wi_1000xm2_anim_open_black, model = EarbudModel.WI_1000XM2)
    else -> BudArt(R.drawable.wi_1000xm2_side_black, R.drawable.wi_1000xm2_front_black, R.drawable.wi_1000xm2_case_black, R.drawable.wi_1000xm2_pair_black, "black", R.raw.wi_1000xm2_anim_pair_black, R.raw.wi_1000xm2_anim_open_black, model = EarbudModel.WI_1000XM2)
}

/** The current earbuds' pictures; provided by the app shell from the colour the earbuds report. */
internal val LocalBudArt = staticCompositionLocalOf { budArt(null) }

/** The currently viewed saved device's ID, so per-device remember() caches refresh when switching. */
internal val LocalActiveDeviceId = staticCompositionLocalOf<String?> { null }

/** Pages one tap deeper than a tab, so each tab stays short. */
internal enum class Page(val title: String, val parent: Page? = null) {
    AUTOMATIONS("Automations"),
    SPOKEN_NOTIFICATIONS("Spoken Notifications", parent = AUTOMATIONS),
    SPEAK_TO_CHAT("Speak-to-Chat"),
    WEARING("Wearing Detection"),
    VOICE_PROMPTS("Voice Prompts"),
    CALLS("Calls"),
    CONNECTION("Connection"),
    SAFE_LISTENING("Safe Listening"),
    FIND("Find My Earbuds"),
    APPEARANCE("Appearance"),
    DATA("Your Data"),
    UPDATES("Updates"),
    HELP("Help and About"),
    BATTERY_HEALTH("Battery Health"),
    BATTERY_WEEK("This Week"),
    BATTERY_ALERTS("Low Battery Alerts")
}

/** True when the system animator duration scale is 0 (reduced motion). */
@Composable
internal fun rememberReduceMotion(): Boolean {
    val context = androidx.compose.ui.platform.LocalContext.current
    return androidx.compose.runtime.remember {
        android.provider.Settings.Global.getFloat(
            context.contentResolver, android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f
        ) <= 0f
    }
}

/** Increments on each ON_RESUME so permissions granted in Android Settings refresh on return. */
@Composable
internal fun rememberResumeTick(): Int {
    val lifecycle = androidx.lifecycle.compose.LocalLifecycleOwner.current.lifecycle
    val tick = androidx.compose.runtime.remember { androidx.compose.runtime.mutableIntStateOf(0) }
    androidx.compose.runtime.DisposableEffect(lifecycle) {
        val observer = androidx.lifecycle.LifecycleEventObserver { _, event ->
            if (event == androidx.lifecycle.Lifecycle.Event.ON_RESUME) tick.intValue++
        }
        lifecycle.addObserver(observer)
        onDispose { lifecycle.removeObserver(observer) }
    }
    return tick.intValue
}

/** Opens a [Page]; provided by the app shell. */
internal val LocalOpenPage = staticCompositionLocalOf<(Page) -> Unit> { {} }
