import os, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
X6 = os.path.normpath(os.path.join(HERE, '..'))
REPO = os.path.normpath(os.path.join(X6, '..', '..', '..'))
RAW_RES = os.path.join(REPO, 'app', 'src', 'main', 'res', 'raw')
REFS = os.path.join(X6, 'refs')
BOARD = sys.argv[1] if len(sys.argv) > 1 else os.path.join(X6, 'board_now')

def fit_tile(im, w, h, bg=(236, 238, 242)):
    im = im.convert('RGBA')
    extrema = im.getchannel('A').getextrema()
    if extrema[0] < 255:
        bbox = im.getchannel('A').getbbox()
        if bbox:
            im = im.crop(bbox)
    else:
        # Opaque studio JPG: trim pure white margin so framing matches cropped transparent PNGs
        gray = im.convert('L').point(lambda p: 255 if p < 245 else 0)
        bbox = gray.getbbox()
        if bbox:
            im = im.crop(bbox)
    pad = int(min(w, h) * 0.08)
    im.thumbnail((w - 2 * pad, h - 2 * pad), Image.LANCZOS)
    canvas = Image.new('RGBA', (w, h), bg + (255,))
    canvas.alpha_composite(im, ((w - im.width) // 2, (h - im.height) // 2))
    return canvas.convert('RGB')

# 1. clay_board.jpg
clay_items = [
    ('Clay Bud Front', os.path.join(BOARD, 'clay_bud_front.png')),
    ('Clay Bud Side Flank', os.path.join(BOARD, 'clay_bud_flank.png')),
    ('Clay Case Closed', os.path.join(BOARD, 'clay_case_closed.png')),
    ('Clay Case Rear', os.path.join(BOARD, 'clay_case_rear.png')),
    ('Clay Case Open', os.path.join(BOARD, 'clay_case_open.png')),
    ('Clay Open Empty Wells', os.path.join(BOARD, 'clay_case_empty_wells.png')),
]
T = 360
clay_sheet = Image.new('RGB', (len(clay_items) * T, T + 26), (225, 228, 232))
cd = ImageDraw.Draw(clay_sheet)
for idx, (label, path) in enumerate(clay_items):
    tile = fit_tile(Image.open(path), T, T, bg=(215, 218, 224))
    clay_sheet.paste(tile, (idx * T, 26))
    cd.text((idx * T + 10, 6), label, fill=(20, 20, 25))
clay_sheet.save(os.path.join(X6, 'clay_board.jpg'), quality=90)

# 2. ref_board.jpg (Sony Official Left vs Our 3D Right + Rear Port/Button/Hinge row)
pairs = [
    ('Sony Ref: Buds Pair Black', 'SunPods 3D: Buds Pair Black', os.path.join(REFS, 'sony_black_1.png'), os.path.join(BOARD, 'ref_buds_pair_black.png'), (255, 255, 255)),
    ('Sony Ref: Buds Pair Silver', 'SunPods 3D: Buds Pair Silver', os.path.join(REFS, 'sony_silver_1.png'), os.path.join(BOARD, 'ref_buds_pair_silver.png'), (255, 255, 255)),
    ('Sony Ref: Closed Case Black', 'SunPods 3D: Closed Case Black', os.path.join(REFS, 'sony_gallery_04.jpg'), os.path.join(BOARD, 'ref_case_closed_black.png'), (255, 255, 255)),
    ('Sony Ref: Open Case Black', 'SunPods 3D: Open Case Black', os.path.join(REFS, 'sony_gallery_05.jpg'), os.path.join(BOARD, 'ref_case_open_black.png'), (255, 255, 255)),
    ('Sony Ref: Empty Well + Hinge', 'SunPods 3D: Empty Well + Hinge', os.path.join(REFS, 'sony_gallery_06.jpg'), os.path.join(BOARD, 'ref_case_open_one_black.png'), (255, 255, 255)),
    ('Sony Ref: Closed Case Silver', 'SunPods 3D: Closed Case Silver', os.path.join(REFS, 'sony_gallery_10.jpg'), os.path.join(BOARD, 'ref_case_closed_silver.png'), (255, 255, 255)),
    ('Sony Ref: Open Case Silver', 'SunPods 3D: Open Case Silver', os.path.join(REFS, 'sony_gallery_11.jpg'), os.path.join(BOARD, 'ref_case_open_silver.png'), (255, 255, 255)),
    ('SunPods 3D Black: Rear (USB-C / Button / Hinge)', 'SunPods 3D Silver: Rear (USB-C / Button / Hinge)', os.path.join(BOARD, 'ref_case_rear_black.png'), os.path.join(BOARD, 'ref_case_rear_silver.png'), (26, 24, 31)),
]
W, H = 380, 320
ref_sheet = Image.new('RGB', (2 * W + 12, len(pairs) * (H + 24)), (242, 242, 245))
rd = ImageDraw.Draw(ref_sheet)
for r, (llabel, rlabel, lp, rp, lbg) in enumerate(pairs):
    y = r * (H + 24)
    rd.text((10, y + 4), llabel, fill=(20, 20, 25))
    rd.text((W + 16, y + 4), rlabel, fill=(20, 20, 25))
    ref_sheet.paste(fit_tile(Image.open(lp), W, H, bg=lbg), (0, y + 22))
    ref_sheet.paste(fit_tile(Image.open(rp), W, H, bg=(26, 24, 31)), (W + 12, y + 22))
ref_sheet.save(os.path.join(X6, 'ref_board.jpg'), quality=90)

# 3. clip_compare.jpg (WF-1000XM6 vs WF-1000XM5 setup clips on app dark bg)
BG = (20, 18, 24)
CT = 220
clip_rows = [
    ('XM6 Open', os.path.join(RAW_RES, 'wf1000xm6_anim_open_black.webp')),
    ('XM5 Open', os.path.join(RAW_RES, 'anim_open.webp')),
    ('XM6 Pair', os.path.join(RAW_RES, 'wf1000xm6_anim_pair_black.webp')),
    ('XM5 Pair', os.path.join(RAW_RES, 'anim_pair.webp')),
]
FRAMES = 6
csheet = Image.new('RGB', (120 + FRAMES * CT, len(clip_rows) * (CT + 6)), BG)
csd = ImageDraw.Draw(csheet)
for r, (label, cp) in enumerate(clip_rows):
    y = r * (CT + 6)
    csd.text((10, y + CT // 2 - 8), label, fill=(230, 230, 235))
    if not os.path.exists(cp):
        continue
    im = Image.open(cp)
    for k in range(FRAMES):
        idx = int(k * (getattr(im, 'n_frames', 1) - 1) / (FRAMES - 1))
        im.seek(idx)
        tile = fit_tile(im.copy(), CT, CT, bg=BG)
        csheet.paste(tile, (120 + k * CT, y))
csheet.save(os.path.join(X6, 'clip_compare.jpg'), quality=90)
print('Generated clay_board.jpg, ref_board.jpg, clip_compare.jpg')
