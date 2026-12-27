"""Compact V2 WebP encoder, verifier, and contact-sheet generator for SunPods media assets.

Usage:
  python pack_v2_webp.py pack --raw-dir <dir> [--repo <path>] [--only turntable,drawables,clips]
                              [--q-tt 82] [--q-pair 82] [--q-small 84]
                              [--q-open 76] [--q-anim-pair 74] [--alpha-q-still 88] [--alpha-q-clip 92]
                              [--max-clip-kb 900] [--replace-nodpi]
  python pack_v2_webp.py verify [--repo <path>] [--baseline <json>] [--sheet <png>]
"""

from __future__ import annotations

import argparse
import glob
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

DEFAULT_REPO = Path(r"C:\Users\peyio\Documents\SonyPodsBattery")
CLIP_OUT_SZ = 512  # animated WebP onboarding clips (2x SSAA from 1024px raw frames)

# Exact 21 turntable files (assets/turntable/*.webp)
TURNTABLE_SPECS: list[tuple[str, str, str]] = [
    ("xm5", "black", "f000.webp"),
    ("wf1000xm6", "black", "wf1000xm6_black.webp"),
    ("wf1000xm6", "silver", "wf1000xm6_silver.webp"),
    ("wf1000xm4", "black", "wf1000xm4_black.webp"),
    ("wf1000xm4", "silver", "wf1000xm4_silver.webp"),
    ("c710n", "black", "c710n_black.webp"),
    ("c710n", "white", "c710n_white.webp"),
    ("c710n", "blue", "c710n_blue.webp"),
    ("c710n", "pink", "c710n_pink.webp"),
    ("wh1000xm6", "black", "wh1000xm6_black.webp"),
    ("wh1000xm6", "silver", "wh1000xm6_silver.webp"),
    ("wh1000xm6", "blue", "wh1000xm6_blue.webp"),
    ("wh1000xm6", "pink", "wh1000xm6_pink.webp"),
    ("wh1000xm5", "black", "wh1000xm5_black.webp"),
    ("wh1000xm5", "silver", "wh1000xm5_silver.webp"),
    ("wh1000xm5", "blue", "wh1000xm5_blue.webp"),
    ("wh1000xm5", "pink", "wh1000xm5_pink.webp"),
    ("wh1000xm4", "black", "wh1000xm4_black.webp"),
    ("wh1000xm4", "silver", "wh1000xm4_silver.webp"),
    ("wh1000xm4", "blue", "wh1000xm4_blue.webp"),
    ("wh1000xm4", "white", "wh1000xm4_white.webp"),
    ("wh1000xm4c", "black", "wh1000xm4c_black.webp"),
    ("wh1000xm4c", "silver", "wh1000xm4c_silver.webp"),
    ("wh1000xm4c", "lavender", "wh1000xm4c_lavender.webp"),
    ("linkbuds_s", "black", "linkbuds_s_black.webp"),
    ("linkbuds_s", "white", "linkbuds_s_white.webp"),
    ("linkbuds_s", "ecru", "linkbuds_s_ecru.webp"),
    ("linkbuds_s", "blue", "linkbuds_s_blue.webp"),
    ("linkbuds_s", "violet", "linkbuds_s_violet.webp"),
    ("linkbuds_clip", "black", "linkbuds_clip_black.webp"),
    ("linkbuds_clip", "green", "linkbuds_clip_green.webp"),
    ("linkbuds_clip", "greige", "linkbuds_clip_greige.webp"),
    ("linkbuds_clip", "lavender", "linkbuds_clip_lavender.webp"),
    ("wf_c510", "black", "wf_c510_black.webp"),
    ("wf_c510", "white", "wf_c510_white.webp"),
    ("wf_c510", "blue", "wf_c510_blue.webp"),
    ("wf_c510", "yellow", "wf_c510_yellow.webp"),
    ("wf_c700n", "black", "wf_c700n_black.webp"),
    ("wf_c700n", "white", "wf_c700n_white.webp"),
    ("wf_c700n", "lavender", "wf_c700n_lavender.webp"),
    ("wf_c700n", "sage", "wf_c700n_sage.webp"),
    ("wf_l900", "gray", "wf_l900_gray.webp"),
    ("wf_l900", "white", "wf_l900_white.webp"),
    ("wh_ult900n", "black", "wh_ult900n_black.webp"),
    ("wh_ult900n", "off_white", "wh_ult900n_off_white.webp"),
    ("wh_ult900n", "forest_gray", "wh_ult900n_forest_gray.webp"),
    ("wh_ch720n", "black", "wh_ch720n_black.webp"),
    ("wh_ch720n", "white", "wh_ch720n_white.webp"),
    ("wh_ch720n", "blue", "wh_ch720n_blue.webp"),
    ("wh_ch720n", "pink", "wh_ch720n_pink.webp"),
    ("wh_h910n", "black", "wh_h910n_black.webp"),
    ("wh_h910n", "red", "wh_h910n_red.webp"),
    ("wh_h910n", "blue", "wh_h910n_blue.webp"),
    ("wh_h910n", "green", "wh_h910n_green.webp"),
    ("wh_h910n", "orange", "wh_h910n_orange.webp"),
    ("wi_1000xm2", "black", "wi_1000xm2_black.webp"),
    ("wi_1000xm2", "silver", "wi_1000xm2_silver.webp"),
]

# Exact 92 drawable-nodpi bases: (device, color, raw_key, out_base, canvas_wh, box, is_pair)
PAIR_BOX_720 = (58, 47, 669, 469)        # proportional to original (80,65,929,652) on 1000x712
BUD_L_BOX_280 = (23, 17, 237, 203)       # proportional to (29,22,305,261) on 360x303
BUD_R_BOX_280 = (43, 17, 257, 203)       # proportional to (55,22,331,261) on 360x303
HP_BOX_280 = (31, 8, 249, 228)           # proportional to (40,10,320,293) on 360x303
CASE_BOX_240 = (2, 2, 238, 192)          # tight with 2px AA safety margin on 240x194

def build_drawable_specs() -> list[tuple[str, str, str, str, tuple[int, int], tuple[int, int, int, int], bool]]:
    specs = []
    # WF-1000XM5 (special base names without prefix; black has no suffix)
    for c in ("black", "silver", "pink"):
        suf = "" if c == "black" else f"_{c}"
        specs.append(("xm5", c, "budL", f"bud_left{suf}", (280, 236), BUD_L_BOX_280, False))
        specs.append(("xm5", c, "budR", f"bud_right{suf}", (280, 236), BUD_R_BOX_280, False))
        specs.append(("xm5", c, "case", f"bud_case{suf}", (240, 194), CASE_BOX_240, False))
        specs.append(("xm5", c, "pair", f"buds_pair{suf}", (720, 512), PAIR_BOX_720, True))
    # Other earbud models
    for dev, cols in (
        ("wf1000xm6", ("black", "silver")),
        ("wf1000xm4", ("black", "silver")),
        ("c710n", ("black", "white", "blue", "pink")),
        ("linkbuds_s", ("black", "white", "ecru", "blue", "violet")),
        ("linkbuds_clip", ("black", "green", "greige", "lavender")),
        ("wf_c510", ("black", "white", "blue", "yellow")),
        ("wf_c700n", ("black", "white", "lavender", "sage")),
        ("wf_l900", ("gray", "white")),
    ):
        for c in cols:
            specs.append((dev, c, "budL", f"{dev}_bud_left_{c}", (280, 236), BUD_L_BOX_280, False))
            specs.append((dev, c, "budR", f"{dev}_bud_right_{c}", (280, 236), BUD_R_BOX_280, False))
            specs.append((dev, c, "case", f"{dev}_bud_case_{c}", (240, 194), CASE_BOX_240, False))
            specs.append((dev, c, "pair", f"{dev}_buds_pair_{c}", (720, 512), PAIR_BOX_720, True))
    # Over-ear headphone models
    for dev, cols in (
        ("wh1000xm6", ("black", "silver", "blue", "pink")),
        ("wh1000xm5", ("black", "silver", "blue", "pink")),
        ("wh1000xm4", ("black", "silver", "blue", "white")),
        ("wh1000xm4c", ("black", "silver", "lavender")),
        ("wh_ult900n", ("black", "off_white", "forest_gray")),
        ("wh_ch720n", ("black", "white", "blue", "pink")),
        ("wh_h910n", ("black", "red", "blue", "green", "orange")),
        ("wi_1000xm2", ("black", "silver")),
    ):
        for c in cols:
            specs.append((dev, c, "side", f"{dev}_side_{c}", (280, 236), HP_BOX_280, False))
            specs.append((dev, c, "front", f"{dev}_front_{c}", (280, 236), HP_BOX_280, False))
            specs.append((dev, c, "case", f"{dev}_case_{c}", (240, 194), CASE_BOX_240, False))
            specs.append((dev, c, "pair", f"{dev}_pair_{c}", (720, 512), PAIR_BOX_720, True))
    return specs

DRAWABLE_SPECS = build_drawable_specs()

# Exact 16 animated WebP clips at smooth 24 fps (42 ms/frame):
# open = 96 frames (~4.03 s), pair = 132 frames (~5.54 s).
CLIP_SPECS: list[tuple[str, str, str, int, int]] = [
    ("xm5_open_black", "anim_open.webp", "open", 96, 42),
    ("xm5_pair_black", "anim_pair.webp", "pair", 132, 42),
    ("xm5_pair_silver", "anim_pair_silver.webp", "pair", 132, 42),
    ("xm5_pair_pink", "anim_pair_pink.webp", "pair", 132, 42),
    ("c710n_open_black", "c710n_anim_open_black.webp", "open", 96, 42),
    ("c710n_pair_black", "c710n_anim_pair_black.webp", "pair", 132, 42),
    ("wf1000xm4_open_black", "wf1000xm4_anim_open_black.webp", "open", 96, 42),
    ("wf1000xm4_pair_black", "wf1000xm4_anim_pair_black.webp", "pair", 132, 42),
    ("wf1000xm6_open_black", "wf1000xm6_anim_open_black.webp", "open", 96, 42),
    ("wf1000xm6_pair_black", "wf1000xm6_anim_pair_black.webp", "pair", 132, 42),
    ("wh1000xm4_open_black", "wh1000xm4_anim_open_black.webp", "open", 96, 42),
    ("wh1000xm4_pair_black", "wh1000xm4_anim_pair_black.webp", "pair", 132, 42),
    ("wh1000xm5_open_black", "wh1000xm5_anim_open_black.webp", "open", 96, 42),
    ("wh1000xm5_pair_black", "wh1000xm5_anim_pair_black.webp", "pair", 132, 42),
    ("wh1000xm6_open_black", "wh1000xm6_anim_open_black.webp", "open", 96, 42),
    ("wh1000xm6_pair_black", "wh1000xm6_anim_pair_black.webp", "pair", 132, 42),
    ("wh1000xm4c_open_black", "wh1000xm4c_anim_open_black.webp", "open", 96, 42),
    ("wh1000xm4c_pair_black", "wh1000xm4c_anim_pair_black.webp", "pair", 132, 42),
    ("linkbuds_s_open_black", "linkbuds_s_anim_open_black.webp", "open", 96, 42),
    ("linkbuds_s_pair_black", "linkbuds_s_anim_pair_black.webp", "pair", 132, 42),
    ("linkbuds_clip_open_black", "linkbuds_clip_anim_open_black.webp", "open", 96, 42),
    ("linkbuds_clip_pair_black", "linkbuds_clip_anim_pair_black.webp", "pair", 132, 42),
    ("wf_c510_open_black", "wf_c510_anim_open_black.webp", "open", 96, 42),
    ("wf_c510_pair_black", "wf_c510_anim_pair_black.webp", "pair", 132, 42),
    ("wf_c700n_open_black", "wf_c700n_anim_open_black.webp", "open", 96, 42),
    ("wf_c700n_pair_black", "wf_c700n_anim_pair_black.webp", "pair", 132, 42),
    ("wf_l900_open_gray", "wf_l900_anim_open_gray.webp", "open", 96, 42),
    ("wf_l900_pair_gray", "wf_l900_anim_pair_gray.webp", "pair", 132, 42),
    ("wh_ult900n_open_black", "wh_ult900n_anim_open_black.webp", "open", 96, 42),
    ("wh_ult900n_pair_black", "wh_ult900n_anim_pair_black.webp", "pair", 132, 42),
    ("wh_ch720n_open_black", "wh_ch720n_anim_open_black.webp", "open", 96, 42),
    ("wh_ch720n_pair_black", "wh_ch720n_anim_pair_black.webp", "pair", 132, 42),
    ("wh_h910n_open_black", "wh_h910n_anim_open_black.webp", "open", 96, 42),
    ("wh_h910n_pair_black", "wh_h910n_anim_pair_black.webp", "pair", 132, 42),
    ("wi_1000xm2_open_black", "wi_1000xm2_anim_open_black.webp", "open", 96, 42),
    ("wi_1000xm2_pair_black", "wi_1000xm2_anim_pair_black.webp", "pair", 132, 42),
]


def tight_bbox(im: Image.Image, alpha_thresh: int = 8) -> tuple[int, int, int, int]:
    arr = np.asarray(im.getchannel("A"))
    ys, xs = np.where(arr > alpha_thresh)
    if xs.size == 0:
        bb = im.getchannel("A").getbbox()
        return bb if bb else (0, 0, im.width, im.height)
    pad = 2
    x0 = max(0, int(xs.min()) - pad)
    y0 = max(0, int(ys.min()) - pad)
    x1 = min(im.width, int(xs.max()) + 1 + pad)
    y1 = min(im.height, int(ys.max()) + 1 + pad)
    return (x0, y0, x1, y1)


def premul_resize(im: Image.Image, size: tuple[int, int]) -> Image.Image:
    """Premultiplied-alpha Lanczos resize prevents dark/white RGB halos on translucent edges."""
    rgba = np.asarray(im.convert("RGBA"), dtype=np.float32) / 255.0
    a = rgba[..., 3:4]
    rgba_pm = np.concatenate([rgba[..., :3] * a, a], axis=-1)
    resized = np.asarray(
        Image.fromarray((np.clip(rgba_pm, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8), "RGBA").resize(
            size, Image.LANCZOS
        ),
        dtype=np.float32,
    ) / 255.0
    ra = resized[..., 3:4]
    rgb = np.where(ra > (1.0 / 255.0), resized[..., :3] / np.maximum(ra, 1.0 / 255.0), 0.0)
    out = np.concatenate([np.clip(rgb, 0.0, 1.0), np.clip(ra, 0.0, 1.0)], axis=-1)
    return Image.fromarray((out * 255.0 + 0.5).astype(np.uint8), "RGBA")


def place_contain(im: Image.Image, canvas_size: tuple[int, int], box: tuple[int, int, int, int]) -> Image.Image:
    im = im.convert("RGBA")
    cropped = im.crop(tight_bbox(im))
    bw, bh = box[2] - box[0], box[3] - box[1]
    scale = min(bw / max(1, cropped.width), bh / max(1, cropped.height))
    w = max(1, round(cropped.width * scale))
    h = max(1, round(cropped.height * scale))
    placed = premul_resize(cropped, (w, h))
    out = Image.new("RGBA", canvas_size, (0, 0, 0, 0))
    out.alpha_composite(placed, (box[0] + (bw - w) // 2, box[1] + (bh - h) // 2))
    return out


def parse_anmf_durations(raw_bytes: bytes) -> list[int]:
    idx = raw_bytes.find(b"ANMF")
    durs: list[int] = []
    while idx != -1:
        if idx + 23 <= len(raw_bytes):
            durs.append(int.from_bytes(raw_bytes[idx + 20 : idx + 23], "little"))
        idx = raw_bytes.find(b"ANMF", idx + 4)
    return durs


def pack_turntable(raw_dir: Path, repo: Path, q: int, alpha_q: int, devices: set[str] | None = None) -> int:
    dst_dir = repo / "app" / "src" / "main" / "assets" / "turntable"
    dst_dir.mkdir(parents=True, exist_ok=True)
    specs = [s for s in TURNTABLE_SPECS if devices is None or s[0] in devices]
    total = 0
    for dev, col, fname in specs:
        src = raw_dir / "stills" / dev / f"pair_{col}.png"
        if not src.exists():
            raise FileNotFoundError(f"Missing turntable source: {src}")
        im = premul_resize(Image.open(src), (800, 570))
        dst = dst_dir / fname
        im.save(dst, format="WEBP", quality=q, alpha_quality=alpha_q, method=6, lossless=False)
        sz = dst.stat().st_size
        total += sz
        print(f"TT  {fname:<28s} 800x570  {sz/1024:6.1f} KB")
    print(f"--> Turntable total: {len(specs)} files, {total/1048576:.3f} MB")
    return total


def pack_drawables(
    raw_dir: Path,
    repo: Path,
    q_pair: int,
    q_small: int,
    alpha_q: int,
    replace_nodpi: bool,
    devices: set[str] | None = None,
) -> int:
    dst_dir = repo / "app" / "src" / "main" / "res" / "drawable-nodpi"
    dst_dir.mkdir(parents=True, exist_ok=True)
    specs = [s for s in DRAWABLE_SPECS if devices is None or s[0] in devices]
    total = 0
    expected_webps = set()
    for dev, col, key, out_base, canvas_wh, box, is_pair in specs:
        src = raw_dir / "stills" / dev / f"{key}_{col}.png"
        if not src.exists():
            raise FileNotFoundError(f"Missing drawable source: {src}")
        out = place_contain(Image.open(src), canvas_wh, box)
        fname = f"{out_base}.webp"
        dst = dst_dir / fname
        q = q_pair if is_pair else q_small
        out.save(dst, format="WEBP", quality=q, alpha_quality=alpha_q, method=6, lossless=False)
        sz = dst.stat().st_size
        total += sz
        expected_webps.add(fname)
        print(f"DN  {fname:<38s} {canvas_wh[0]}x{canvas_wh[1]}  q={q}  {sz/1024:5.1f} KB")
    if replace_nodpi:
        removed = 0
        for p in sorted(dst_dir.glob("*.png")):
            if f"{p.stem}.webp" in expected_webps:
                p.unlink()
                removed += 1
        print(f"--> Removed {removed} replaced .png files from drawable-nodpi")
    print(f"--> Drawable-nodpi total: {len(specs)} files, {total/1048576:.3f} MB")
    return total


def _find_magick() -> str | None:
    exe = shutil.which("magick")
    if exe:
        return exe
    for pattern in (
        r"C:\Program Files\ImageMagick-*\magick.exe",
        r"C:\Program Files (x86)\ImageMagick-*\magick.exe",
    ):
        hits = sorted(glob.glob(pattern))
        if hits:
            return hits[-1]
    return None


MAGICK_EXE = _find_magick()


def patch_anmf_durations(raw: bytes, base_ms: int, target_ms: int) -> bytes:
    """Rewrite each ANMF frame duration from base_ms ticks to target_ms ticks.

    ImageMagick's animated WebP writer steps delays in 1/100 s ticks, so a 24 fps
    clip is encoded at 40 ms/frame and then patched to exact 42 ms/frame here.
    """
    buf = bytearray(raw)
    idx = buf.find(b"ANMF")
    count = 0
    while idx != -1:
        if idx + 23 > len(buf):
            raise ValueError("truncated ANMF chunk")
        dur = int.from_bytes(buf[idx + 20 : idx + 23], "little")
        units = max(1, round(dur / base_ms))
        new_dur = units * target_ms
        if new_dur > 0xFFFFFF:
            raise ValueError(f"ANMF duration overflow: {new_dur}")
        buf[idx + 20 : idx + 23] = new_dur.to_bytes(3, "little")
        count += 1
        idx = buf.find(b"ANMF", idx + 4)
    if count == 0:
        raise ValueError("no ANMF frames in encoded WebP")
    return bytes(buf)


def encode_clip(frames: list[Image.Image], dst: Path, duration_ms: int, q: int, alpha_q: int, method: int = 4) -> int:
    if MAGICK_EXE:
        # ImageMagick exposes libwebp's lossy alpha-quality option for animations,
        # which Pillow's animated save path ignores (keeping alpha lossless and ~40% larger).
        base_ms = 40  # `-set delay 4` = 4/100 s per frame, patched to exact duration_ms below
        with tempfile.TemporaryDirectory(prefix="sunpods-webp-") as td:
            paths = []
            for i, fr in enumerate(frames):
                p = os.path.join(td, f"f{i:04d}.png")
                fr.save(p, format="PNG", compress_level=1)
                paths.append(p)
            cmd = [
                MAGICK_EXE,
                *paths,
                "-set", "delay", str(base_ms // 10),
                "-loop", "0",
                "-quality", str(q),
                "-define", f"webp:alpha-quality={alpha_q}",
                "-define", "webp:alpha-compression=1",
                "-define", f"webp:method={method}",
                str(dst),
            ]
            subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        raw = dst.read_bytes()
        patched = patch_anmf_durations(raw, base_ms, duration_ms)
        durs = parse_anmf_durations(patched)
        exp_total = len(frames) * duration_ms
        if sum(durs) != exp_total:
            raise ValueError(f"{dst.name}: patched duration {sum(durs)}ms != expected {exp_total}ms")
        dst.write_bytes(patched)
        return dst.stat().st_size
    frames[0].save(
        dst,
        format="WEBP",
        save_all=True,
        append_images=frames[1:],
        duration=duration_ms,
        loop=0,
        quality=q,
        alpha_quality=alpha_q,
        method=method,
        lossless=False,
        allow_mixed=False,
    )
    return dst.stat().st_size


def center_horizontal(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    x0, _, x1, _ = tight_bbox(im)
    shift_x = round(im.width / 2.0 - (x0 + x1) / 2.0)
    if shift_x == 0:
        return im
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    out.alpha_composite(im, (shift_x, 0))
    return out


def pack_clips(
    raw_dir: Path,
    repo: Path,
    q_open: int,
    q_pair: int,
    alpha_q: int,
    max_clip_kb: int,
    devices: set[str] | None = None,
) -> int:
    dst_dir = repo / "app" / "src" / "main" / "res" / "raw"
    dst_dir.mkdir(parents=True, exist_ok=True)
    specs = [s for s in CLIP_SPECS if devices is None or s[0].rsplit("_", 2)[0] in devices]
    total = 0
    for folder, fname, kind, expected_n, dur_ms in specs:
        src_dir = raw_dir / "clips" / folder
        files = sorted(src_dir.glob("f*.png"))
        if not files:
            raise FileNotFoundError(f"Missing clip frames in {src_dir}")
        if len(files) != expected_n:
            raise ValueError(f"{folder}: expected {expected_n} frames, got {len(files)}")
        frames = [premul_resize(center_horizontal(Image.open(f)), (CLIP_OUT_SZ, CLIP_OUT_SZ)) for f in files]
        first_a = np.asarray(frames[0], dtype=np.float32)
        last_a = np.asarray(frames[-1], dtype=np.float32)
        loop_diff = float(np.abs(first_a - last_a).mean())
        clipped = 0
        for fr in frames:
            a = np.asarray(fr)[..., 3]
            if a[0, :].max() > 16 or a[-1, :].max() > 16 or a[:, 0].max() > 16 or a[:, -1].max() > 16:
                clipped += 1
        dst = dst_dir / fname
        q = q_open if kind == "open" else q_pair
        qa = alpha_q
        sz = encode_clip(frames, dst, dur_ms, q, qa, method=4)
        # Gentle adaptive fallback only if a busy clip exceeds the KB ceiling;
        # keep quality >= 78 and alpha >= 92 so clips never turn blurry or pixelated on high-DPI phones.
        while sz > max_clip_kb * 1024 and q > 78:
            q -= 2
            qa = max(92, qa - 1)
            sz = encode_clip(frames, dst, dur_ms, q, qa, method=4)
        total += sz
        raw_bytes = dst.read_bytes()
        anmf = parse_anmf_durations(raw_bytes)
        print(
            f"RAW {fname:<32s} {len(frames):2d}f@{dur_ms}ms  q={q} aq={qa}  {sz/1024:5.1f} KB  "
            f"clipped={clipped} loop_diff={loop_diff:.2f} anmf={len(anmf)}"
        )
    print(f"--> Raw clips total: {len(specs)} files, {total/1048576:.3f} MB")
    return total


def build_contact_sheet(repo: Path, sheet_path: Path) -> None:
    dark_bg = (20, 18, 24, 255)
    light_bg = (242, 240, 236, 255)
    tt_dir = repo / "app" / "src" / "main" / "assets" / "turntable"
    dn_dir = repo / "app" / "src" / "main" / "res" / "drawable-nodpi"
    raw_dir = repo / "app" / "src" / "main" / "res" / "raw"

    W, H = 1920, 1280
    sheet = Image.new("RGBA", (W, H), (14, 13, 18, 255))
    draw = ImageDraw.Draw(sheet)

    def paste_rgba(im: Image.Image, x: int, y: int, tw: int, th: int, bg: tuple[int, int, int, int], label: str) -> None:
        tile = Image.new("RGBA", (tw, th), bg)
        im_c = im.convert("RGBA")
        s = min((tw - 16) / im_c.width, (th - 34) / im_c.height)
        nw, nh = max(1, round(im_c.width * s)), max(1, round(im_c.height * s))
        im_r = premul_resize(im_c, (nw, nh))
        tile.alpha_composite(im_r, ((tw - nw) // 2, 6 + (th - 30 - nh) // 2))
        d_tile = ImageDraw.Draw(tile)
        tc = (230, 228, 235, 255) if bg[0] < 100 else (30, 28, 35, 255)
        d_tile.text((8, th - 20), label, fill=tc)
        sheet.alpha_composite(tile, (x, y))

    # Row 1: 7 turntable hero stills (dark & light alternating to audit alpha halos!)
    draw.text((16, 8), "TURNTABLE FIRST-LAUNCH HERO STILLS (800x570 WebP) - Dark & Light Alpha Audit", fill=(220, 220, 230, 255))
    tt_samples = [
        ("f000.webp", dark_bg),
        ("wf1000xm6_silver.webp", dark_bg),
        ("wf1000xm4_black.webp", light_bg),
        ("c710n_blue.webp", light_bg),
        ("wh1000xm6_pink.webp", dark_bg),
        ("wh1000xm5_silver.webp", dark_bg),
        ("wh1000xm4_white.webp", dark_bg),
    ]
    tw = (W - 32 - 6 * 8) // 7
    for i, (fn, bg) in enumerate(tt_samples):
        paste_rgba(Image.open(tt_dir / fn), 16 + i * (tw + 8), 32, tw, 210, bg, fn.replace(".webp", ""))

    # Row 2: 8 drawable-nodpi tight-framed stills
    draw.text((16, 256), "DRAWABLE-NODPI TIGHT STILLS (280x236 / 240x194 WebP)", fill=(220, 220, 230, 255))
    dn_samples = [
        ("bud_left.webp", light_bg),
        ("bud_right.webp", dark_bg),
        ("bud_case_silver.webp", dark_bg),
        ("wf1000xm6_bud_left_silver.webp", dark_bg),
        ("c710n_bud_case_blue.webp", light_bg),
        ("wh1000xm6_side_black.webp", light_bg),
        ("wh1000xm5_front_silver.webp", dark_bg),
        ("wh1000xm4_case_white.webp", dark_bg),
    ]
    tw2 = (W - 32 - 7 * 8) // 8
    for i, (fn, bg) in enumerate(dn_samples):
        paste_rgba(Image.open(dn_dir / fn), 16 + i * (tw2 + 8), 280, tw2, 210, bg, fn.replace(".webp", ""))

    # Row 3: XM5 open + pair_black + pair_silver keyframes
    def clip_row(y: int, title: str, clip_name: str, idxs: list[int], bg: tuple[int, int, int, int]) -> None:
        draw.text((16, y), title, fill=(220, 220, 230, 255))
        im = Image.open(raw_dir / clip_name)
        tw3 = (W - 32 - (len(idxs) - 1) * 8) // len(idxs)
        for j, fi in enumerate(idxs):
            fi_c = min(fi, max(0, im.n_frames - 1))
            im.seek(fi_c)
            fr = im.convert("RGBA").copy()
            paste_rgba(fr, 16 + j * (tw3 + 8), y + 22, tw3, 215, bg, f"f{fi_c}/{im.n_frames}")

    clip_row(508, "CLIP: anim_open.webp (XM5 Black Open - 96f @ 42ms / 24 fps)", "anim_open.webp", [0, 12, 24, 40, 52, 62, 78, 92], dark_bg)
    clip_row(762, "CLIP: wf1000xm4_anim_pair_black.webp (132f @ 42ms - lift, touch hold, pulse)", "wf1000xm4_anim_pair_black.webp", [0, 18, 38, 58, 72, 88, 95, 120], dark_bg)
    clip_row(1016, "CLIP: wh1000xm6_anim_pair_black.webp (132f @ 42ms - button hold, blue LED flash)", "wh1000xm6_anim_pair_black.webp", [0, 16, 34, 50, 74, 86, 96, 124], light_bg)

    sheet_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.convert("RGB").save(sheet_path, optimize=True)
    print(f"Saved contact sheet: {sheet_path} ({sheet_path.stat().st_size/1024:.1f} KB)")


def verify(repo: Path, baseline_path: Path | None, sheet_path: Path | None) -> None:
    tt_dir = repo / "app" / "src" / "main" / "assets" / "turntable"
    dn_dir = repo / "app" / "src" / "main" / "res" / "drawable-nodpi"
    raw_dir = repo / "app" / "src" / "main" / "res" / "raw"

    errors: list[str] = []
    # 1. Turntable
    tt_files = sorted(tt_dir.glob("*"))
    tt_expected = {f for _, _, f in TURNTABLE_SPECS}
    tt_actual = {p.name for p in tt_files}
    if tt_actual != tt_expected:
        errors.append(f"turntable mismatch: missing={tt_expected - tt_actual} extra={tt_actual - tt_expected}")
    tt_bytes = 0
    for p in tt_files:
        tt_bytes += p.stat().st_size
        with Image.open(p) as im:
            if im.format != "WEBP" or im.size != (800, 570) or im.mode != "RGBA":
                errors.append(f"turntable bad file: {p.name} fmt={im.format} size={im.size} mode={im.mode}")

    # 2. Drawable-nodpi
    dn_files = sorted(dn_dir.glob("*"))
    dn_expected = {f"{base}.webp" for _, _, _, base, _, _, _ in DRAWABLE_SPECS}
    dn_actual = {p.name for p in dn_files}
    leftover_png = [p.name for p in dn_files if p.suffix.lower() == ".png"]
    if leftover_png:
        errors.append(f"drawable-nodpi still has {len(leftover_png)} PNGs: {leftover_png[:5]}")
    if dn_actual != dn_expected:
        errors.append(f"drawable-nodpi mismatch: missing={dn_expected - dn_actual} extra={dn_actual - dn_expected}")
    expected_sizes = {f"{base}.webp": wh for _, _, _, base, wh, _, _ in DRAWABLE_SPECS}
    dn_bytes = 0
    for p in dn_files:
        dn_bytes += p.stat().st_size
        if p.suffix.lower() != ".webp":
            continue
        with Image.open(p) as im:
            if im.format != "WEBP" or im.size != expected_sizes.get(p.name) or im.mode != "RGBA":
                errors.append(f"drawable bad file: {p.name} fmt={im.format} size={im.size} mode={im.mode}")

    # 3. Raw clips
    raw_files = sorted(raw_dir.glob("*"))
    raw_expected = {f for _, f, _, _, _ in CLIP_SPECS}
    raw_actual = {p.name for p in raw_files}
    if raw_actual != raw_expected:
        errors.append(f"raw mismatch: missing={raw_expected - raw_actual} extra={raw_actual - raw_expected}")
    expected_clip = {f: (n, d) for _, f, _, n, d in CLIP_SPECS}
    raw_bytes = 0
    for p in raw_files:
        raw_bytes += p.stat().st_size
        anmf = parse_anmf_durations(p.read_bytes())
        total_ms = sum(anmf)
        with Image.open(p) as im:
            exp_n, exp_d = expected_clip.get(p.name, (0, 0))
            exp_total = exp_n * exp_d
            # libwebp coalesces consecutive identical hold frames into longer ANMF durations.
            if (
                im.format != "WEBP"
                or im.size != (CLIP_OUT_SZ, CLIP_OUT_SZ)
                or im.n_frames != len(anmf)
                or im.n_frames < max(16, exp_n // 2)
                or im.n_frames > exp_n
            ):
                errors.append(
                    f"raw bad clip: {p.name} fmt={im.format} size={im.size} n_frames={im.n_frames} anmf={len(anmf)} exp<={exp_n}"
                )
            elif any(d <= 0 for d in anmf) or abs(total_ms - exp_total) > 120:
                errors.append(f"raw bad duration: {p.name} total={total_ms}ms exp~{exp_total}ms sample={anmf[:5]}")

    print("\n=== BEFORE vs AFTER MEDIA SIZE REPORT ===")
    if baseline_path and baseline_path.exists():
        base = json.loads(baseline_path.read_text(encoding="utf-8"))
        b_tt = sum(base["turntable"].values())
        b_dn = sum(base["drawable_nodpi"].values())
        b_raw = sum(base["raw"].values())
    else:
        b_tt = b_dn = b_raw = 0
    for label, b_sz, a_sz, cnt in (
        ("assets/turntable", b_tt, tt_bytes, len(tt_files)),
        ("res/drawable-nodpi", b_dn, dn_bytes, len(dn_files)),
        ("res/raw", b_raw, raw_bytes, len(raw_files)),
    ):
        pct = (100.0 * (a_sz - b_sz) / b_sz) if b_sz else 0.0
        print(f"  {label:<20s}: {cnt:2d} files | {b_sz/1048576:6.3f} MB -> {a_sz/1048576:6.3f} MB ({pct:+.1f}%)")
    b_tot = b_tt + b_dn + b_raw
    a_tot = tt_bytes + dn_bytes + raw_bytes
    pct_tot = (100.0 * (a_tot - b_tot) / b_tot) if b_tot else 0.0
    print(f"  {'TOTAL MEDIA':<20s}: {len(tt_files)+len(dn_files)+len(raw_files):3d} files | {b_tot/1048576:6.3f} MB -> {a_tot/1048576:6.3f} MB ({pct_tot:+.1f}%)")

    if sheet_path:
        build_contact_sheet(repo, sheet_path)

    if errors:
        print("\nVERIFICATION FAILED:")
        for e in errors:
            print("  ERROR:", e)
        sys.exit(1)
    expected_total = len(tt_expected) + len(dn_expected) + len(raw_expected)
    print(f"\nVERIFICATION PASSED: {expected_total}/{expected_total} WebP RGBA files clean, zero leftover PNGs.")


def main() -> None:
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)

    pk = sub.add_parser("pack")
    pk.add_argument("--raw-dir", type=Path, required=True)
    pk.add_argument("--repo", type=Path, default=DEFAULT_REPO)
    pk.add_argument("--only", default="turntable,drawables,clips")
    pk.add_argument("--devices", default=None)
    pk.add_argument("--q-tt", type=int, default=82)
    pk.add_argument("--q-pair", type=int, default=82)
    pk.add_argument("--q-small", type=int, default=84)
    pk.add_argument("--q-open", type=int, default=84)
    pk.add_argument("--q-anim-pair", type=int, default=84)
    pk.add_argument("--alpha-q-still", type=int, default=90)
    pk.add_argument("--alpha-q-clip", type=int, default=94)
    pk.add_argument("--max-clip-kb", type=int, default=1800)
    pk.add_argument("--replace-nodpi", action="store_true")

    vf = sub.add_parser("verify")
    vf.add_argument("--repo", type=Path, default=DEFAULT_REPO)
    vf.add_argument("--baseline", type=Path, default=None)
    vf.add_argument("--sheet", type=Path, default=None)

    args = p.parse_args()
    if args.cmd == "pack":
        parts = {s.strip() for s in args.only.split(",") if s.strip()}
        devices = {s.strip() for s in args.devices.split(",") if s.strip()} if args.devices else None
        if "turntable" in parts:
            pack_turntable(args.raw_dir, args.repo, args.q_tt, args.alpha_q_still, devices)
        if "drawables" in parts:
            pack_drawables(args.raw_dir, args.repo, args.q_pair, args.q_small, args.alpha_q_still, args.replace_nodpi, devices)
        if "clips" in parts:
            pack_clips(args.raw_dir, args.repo, args.q_open, args.q_anim_pair, args.alpha_q_clip, args.max_clip_kb, devices)
    elif args.cmd == "verify":
        verify(args.repo, args.baseline, args.sheet)


if __name__ == "__main__":
    main()
