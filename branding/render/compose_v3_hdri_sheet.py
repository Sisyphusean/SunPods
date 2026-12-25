"""Compose the live hero3d HDRI visual QA sheet from raw debugShot PNGs."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

REPO = Path(__file__).resolve().parents[2]
RAW = REPO / "qa_out" / "v3_hdri_raw"
OUT = REPO / "qa_out" / "v3_wired_hdri_sheet.png"

NAMES = {
    "xm5": "WF-1000XM5",
    "wf1000xm6": "WF-1000XM6",
    "wf1000xm4": "WF-1000XM4",
    "c710n": "WF-C710N",
    "wh1000xm6": "WH-1000XM6",
    "wh1000xm5": "WH-1000XM5",
    "wh1000xm4": "WH-1000XM4",
}


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for c in candidates:
        if Path(c).exists():
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()


def premul_resize(im: Image.Image, size: tuple[int, int]) -> Image.Image:
    return im.convert("RGBA").resize(size, Image.LANCZOS)


def main() -> None:
    manifest = json.loads((RAW / "manifest.json").read_text(encoding="utf-8"))
    devices = manifest["devices"]
    max_cols = max(len(d["colors"]) for d in devices)

    pad = 20
    label_w = 190
    tile_w, tile_h = 402, 286
    gap = 10
    header_h = 68
    row_label_h = 24
    row_h = row_label_h + tile_h + gap

    W = pad * 2 + label_w + max_cols * tile_w + (max_cols - 1) * gap
    H = header_h + len(devices) * row_h + pad

    sheet = Image.new("RGBA", (W, H), (13, 12, 17, 255))
    draw = ImageDraw.Draw(sheet)
    f_title = load_font(26, bold=True)
    f_sub = load_font(14)
    f_row = load_font(19, bold=True)
    f_col = load_font(14)
    f_tag = load_font(12)

    draw.text((pad, 14), "SunPods hero3d — all 7 wired devices · live app/src/main/assets/hero3d/index.html", font=f_title, fill=(238, 236, 244, 255))
    draw.text((pad, 44), f"studio_small_09_512.hdr PMREM + AgX tone mapping · all colorways · rendered at {manifest['width']}x{manifest['height']}", font=f_sub, fill=(160, 158, 174, 255))

    for r, dev in enumerate(devices):
        y = header_h + r * row_h
        did = dev["id"]
        draw.text((pad, y + 4), NAMES.get(did, did), font=f_row, fill=(232, 230, 240, 255))
        draw.text((pad, y + 30), did, font=f_col, fill=(140, 138, 156, 255))
        draw.text((pad, y + 50), f"{len(dev['colors'])} colorway{'s' if len(dev['colors']) != 1 else ''}", font=f_tag, fill=(112, 110, 128, 255))
        for c, color in enumerate(dev["colors"]):
            x = pad + label_w + c * (tile_w + gap)
            ty = y + row_label_h
            panel = Image.new("RGBA", (tile_w, tile_h), (25, 24, 32, 255))
            pdraw = ImageDraw.Draw(panel)
            pdraw.rectangle([0, 0, tile_w - 1, tile_h - 1], outline=(48, 46, 60, 255))
            src = RAW / f"{did}_{color}.png"
            im = premul_resize(Image.open(src), (tile_w, tile_h))
            panel.alpha_composite(im)
            draw.text((x + 10, ty + tile_h - 21), color, font=f_col, fill=(225, 223, 235, 255))
            sheet.alpha_composite(panel, (x, ty))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet.convert("RGB").save(OUT, optimize=True)
    print(f"Saved {OUT} ({W}x{H}, {OUT.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
