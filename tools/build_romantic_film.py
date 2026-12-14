# -*- coding: utf-8 -*-
"""
《2026 · 致蕊蕊的光影情书》电影级浪漫微电影剪辑渲染器
- 1280x720, 24fps 电影帧率, 2.12:1 宽银幕黑边字幕构图（字幕零遮挡人像与手账字迹）
- 横屏 Ken Burns 缓推/缓拉/轻摇运镜、竖屏景深单帧相纸、同日双拼电影对画面（Diptych）
- 35mm 暖金漏光交叉溶画转场（Film Light Leak）+ 克制漂浮星尘光斑
- 与 audio/beauty_and_the_beast.mp3 情绪起伏精准卡点，输出 H.264 yuv420p + faststart MP4
"""
import math
import os
import subprocess
import sys
import time
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "video")
OUT_MP4 = os.path.join(OUT_DIR, "our-2026-film.mp4")
OUT_POSTER = os.path.join(OUT_DIR, "our-2026-film-poster.webp")
AUDIO_SRC = os.path.join(ROOT, "audio", "beauty_and_the_beast.mp3")

W, H = 1280, 720
FPS = 24
BAR_H = 58          # 上下影院黑边高度，确保字幕绝不遮挡画面与人脸
VIEW_Y0 = BAR_H
VIEW_Y1 = H - BAR_H
VIEW_H = VIEW_Y1 - VIEW_Y0  # 604px
TRANS_DUR = 0.75    # 暖金漏光交叉溶画转场时长（秒）

FONT_SERIF_ZH = r"C:\Windows\Fonts\STSONG.TTF"
FONT_KAITI_ZH = r"C:\Windows\Fonts\STKAITI.TTF"
FONT_LATIN_IT = r"C:\Windows\Fonts\georgiai.ttf"
FONT_LATIN_RG = r"C:\Windows\Fonts\georgia.ttf"
FONT_FALLBACK = r"C:\Windows\Fonts\msyh.ttc"


def load_font(path, size):
    for p in (path, FONT_FALLBACK):
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


F_TITLE_BIG = load_font(FONT_SERIF_ZH, 56)
F_TITLE_SUB = load_font(FONT_KAITI_ZH, 29)
F_TITLE_EN = load_font(FONT_LATIN_IT, 21)
F_KICKER = load_font(FONT_LATIN_RG, 17)
F_DATE_ZH = load_font(FONT_SERIF_ZH, 18)
F_SUB_ZH = load_font(FONT_SERIF_ZH, 24)
F_SUB_POEM = load_font(FONT_KAITI_ZH, 26)
F_END_BIG = load_font(FONT_SERIF_ZH, 46)
F_END_SUB = load_font(FONT_KAITI_ZH, 26)

# 精选四乐章分镜脚本（精准对齐 beauty_and_the_beast.mp3 0:00~1:38 情绪曲线，总长 ~98s）
SCENES = [
    # ===== 序幕片头（0:00–0:05.5，钢琴轻柔序奏）=====
    {
        "type": "title",
        "dur": 5.6,
        "kicker": "A PRIVATE FILM FOR RUIRUI  ·  MMXXVI",
        "title": "致蕊蕊的光影情书",
        "sub": "2026.02.28  —  2026.12.31  ·  我们的这一年",
    },

    # ===== 第一乐章 · 初春遇光（0:05.5–0:22）=====
    {
        "type": "portrait_solo",
        "dur": 4.2,
        "img": "images/IMG_20260228_150029.jpg",
        "kicker": "CHAPTER I  ·  2026.02.28  ·  顾村公园",
        "sub": "春天是从顾村公园的摩天轮和樱花开始的，也是从遇见你开始的。",
        "pan": (0.0, 0.015),
    },
    {
        "type": "full",
        "dur": 4.2,
        "img": "images/4c3b5dfdb6d8f5b158061e509831c605.jpg",
        "kicker": "2026.03.13  ·  CONFESSION DAY",
        "sub": "那一天鼓起勇气说出藏在心底的话，从此日历上有了我们的 D+0。",
        "zoom": (1.01, 1.09),
        "pan": (-0.01, 0.01),
        "anchor_y": 0.48,
    },
    {
        "type": "diptych",
        "dur": 4.6,
        "imgs": ["images/IMG_20260314_153548.jpg", "images/IMG_20260314_182751.jpg"],
        "kicker": "2026.03.14  ·  白色情人节",
        "sub": "在春风和花海里牵起你的手，风都是甜的。",
    },
    {
        "type": "diptych",
        "dur": 4.2,
        "imgs": ["images/zoo1.jpg", "images/zoo2.jpg"],
        "kicker": "2026.03.21  ·  动物园的快乐日常",
        "sub": "别人在看可爱的动物宝宝，我们在认真讨论鸭子的一百种做法。",
    },

    # ===== 第二乐章 · 烟火与童话（0:22–0:47，弦乐推向第一次高潮）=====
    {
        "type": "full",
        "dur": 4.3,
        "img": "images/IMG_20260328_143034.jpg",
        "kicker": "CHAPTER II  ·  2026.03.28  ·  深海蓝光水母",
        "sub": "「想成为长生不老的水母，永远和你在一起。」",
        "zoom": (1.02, 1.10),
        "pan": (0.015, -0.01),
        "anchor_y": 0.44,
    },
    {
        "type": "diptych",
        "dur": 4.2,
        "imgs": ["images/tz1.jpg", "images/IMG_20260307_165005.jpg"],
        "kicker": "2026.03.28  ·  田子坊  ·  PER ASPERA AD ASTRA",
        "sub": "「循此苦旅，终抵群星」——那时的心愿，后来真的被我们一起实现了。",
    },
    {
        "type": "portrait_solo",
        "dur": 4.4,
        "img": "images/IMG_20260401_172642.jpg",
        "kicker": "2026.04.01  ·  樱花飞舞时",
        "sub": "花瓣落满肩头的那一刻，我只记得你仰起头看樱花的眼睛有多亮。",
        "pan": (0.012, -0.01),
    },
    {
        "type": "diptych",
        "dur": 4.2,
        "imgs": ["images/hat.jpg", "images/disney.jpg"],
        "kicker": "2026.05.06  ·  DISNEYLAND  ·  我的公主殿下",
        "sub": "每个人都想成为公主——但在我这里，你本来就是被偏爱的公主。",
    },
    {
        "type": "full",
        "dur": 4.8,
        "img": "images/firework2.jpg",
        "kicker": "2026.05.06  ·  城堡烟花之夜",
        "sub": "烟花易逝，人情长存。对我来说，真正的烟花是你眼瞳中的光亮。",
        "zoom": (1.00, 1.11),
        "pan": (0.0, -0.018),
        "anchor_y": 0.62,
    },

    # ===== 第三乐章 · 山海、珍藏与生日（0:47–1:06，温柔回落再昂扬）=====
    {
        "type": "diptych",
        "dur": 4.6,
        "imgs": ["images/island2.jpg", "images/island1.jpg"],
        "kicker": "CHAPTER III  ·  2026.05.29  ·  花鸟岛的山与海",
        "sub": "海风、花墙、灯塔与你——那一刻我很想让时间停住。",
    },
    {
        "type": "full",
        "dur": 4.3,
        "img": "images/grauate.jpg",
        "kicker": "2026  ·  毕业论文致谢里的名字",
        "sub": "你把我认真写进了毕业论文致谢，那是我这辈子收到过最重的情书。",
        "zoom": (1.01, 1.09),
        "pan": (-0.01, -0.01),
        "anchor_y": 0.36,
    },
    {
        "type": "diptych_land",
        "dur": 4.3,
        "imgs": ["images/flower.jpg", "images/lovecard.jpg"],
        "kicker": "ON PERMANENT RECORD  ·  永不凋零的爱",
        "sub": "亲手折下的花与书桌最显眼处的情书，纸会泛黄，心动永远崭新。",
    },
    {
        "type": "diptych",
        "dur": 4.4,
        "imgs": ["images/08bbc4c35261c116602569ac309a4072.jpg", "images/11392ceb452849a39f78664b39617d79.jpg"],
        "kicker": "2026.07.20  ·  你的 23 岁生日",
        "sub": "盛夏的鲜花与笑颜，开启了我们并肩奔赴的 2026 下半场。",
    },

    # ===== 第四乐章 · 09.01 尼泊尔押花手账本高光蒙太奇（交响华尔兹终极高潮！）=====
    {
        "type": "journal",
        "dur": 3.8,
        "img": "images/journal/0.webp",
        "kicker": "CHAPTER IV  ·  2026.09.01  ·  东方明珠下 · 尼泊尔押花手账本",
        "sub": "谢谢你亲手为我装订出这本独一无二的尼泊尔手工手账本。",
    },
    {
        "type": "journal",
        "dur": 3.8,
        "img": "images/journal/2.webp",
        "kicker": "NEPAL JOURNAL  ·  PAGE 02  ·  爱在日落黄昏",
        "sub": "「爱在日落黄昏」——百叶窗里的暮光，与永不凋谢的红花海。",
    },
    {
        "type": "journal",
        "dur": 3.8,
        "img": "images/journal/3.webp",
        "kicker": "NEPAL JOURNAL  ·  PAGE 03  ·  日落金山",
        "sub": "「有人说，看见日落金山，会幸福一辈子。」",
    },
    {
        "type": "journal",
        "dur": 3.8,
        "img": "images/journal/4.webp",
        "kicker": "NEPAL JOURNAL  ·  PAGE 04  ·  花鸟岛的海",
        "sub": "「花鸟岛的海，是和你一起 ♥」",
    },
    {
        "type": "journal",
        "dur": 3.9,
        "img": "images/journal/6.webp",
        "kicker": "NEPAL JOURNAL  ·  PAGE 06  ·  小王子与星空",
        "sub": "「你是落在我生命里的一束光。」",
    },
    {
        "type": "journal",
        "dur": 4.2,
        "img": "images/journal/7.webp",
        "kicker": "NEPAL JOURNAL  ·  PAGE 07  ·  玫瑰窗里的日出",
        "sub": "「世界上有五千朵一模一样的玫瑰，但只有你，是我独一无二的玫瑰。」",
    },
    {
        "type": "journal",
        "dur": 4.2,
        "img": "images/journal/9.webp",
        "kicker": "NEPAL JOURNAL  ·  PAGE 09  ·  永不熄灭的蜡烛",
        "sub": "「这是一只永不熄灭的蜡烛，你可以许无数个愿望！」",
    },

    # ===== 终幕定格 · 山海相伴合照 & 寄往 2027 尾声 =====
    {
        "type": "full",
        "dur": 6.6,
        "img": "images/together.jpg",
        "kicker": "2026  →  2027  ·  山海与你，皆是归处",
        "sub": "谢谢你，把 2026 过成了我最喜欢的电影。",
        "zoom": (1.00, 1.09),
        "pan": (0.0, -0.008),
        "anchor_y": 0.42,
    },
    {
        "type": "end",
        "dur": 6.8,
        "kicker": "TO BE CONTINUED  ·  2027 & ALWAYS",
        "title": "2027，继续牵手一起走",
        "sub": "新年快乐，我的宝宝  ·  永远偏爱你",
    },
]


def ease_in_out(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def load_rgb(rel_path, max_side=1600):
    p = os.path.join(ROOT, rel_path)
    with Image.open(p) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        if max(im.size) > max_side:
            im.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        # 柔和胶片微暖提亮（保留自然肤色）
        im = ImageEnhance.Color(im).enhance(1.06)
        im = ImageEnhance.Contrast(im).enhance(1.04)
        return im


def make_blurred_bg(im, tw=W, th=VIEW_H, darken=0.40):
    # 生成电影景深柔焦底板，稍微放大 1.12x 供缓慢水平漂移
    bw = int(tw * 1.14)
    bh = int(th * 1.14)
    scale = max(bw / im.width, bh / im.height)
    nw, nh = max(bw, int(im.width * scale)), max(bh, int(im.height * scale))
    small = im.resize((max(160, nw // 4), max(90, nh // 4)), Image.Resampling.BILINEAR)
    small = small.filter(ImageFilter.GaussianBlur(radius=9))
    bg = small.resize((nw, nh), Image.Resampling.BILINEAR)
    x0 = (nw - bw) // 2
    y0 = (nh - bh) // 2
    bg = bg.crop((x0, y0, x0 + bw, y0 + bh))
    arr = np.asarray(bg, dtype=np.float32)
    arr[:, :, 0] *= darken * 1.06
    arr[:, :, 1] *= darken * 0.99
    arr[:, :, 2] *= darken * 0.93
    return np.clip(arr, 0, 255).astype(np.uint8)


def make_vignette_mask(w, h):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx / w - 0.5) * 2.0
    ny = (yy / h - 0.5) * 2.0
    dist = np.sqrt(nx * nx * 0.85 + ny * ny * 1.15)
    vig = 1.0 - np.clip((dist - 0.52) * 0.52, 0.0, 0.44)
    return vig[:, :, None]


def make_light_leak_map(w, h):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # 温暖香槟金 + 珊瑚橘对角电影漏光质感
    g1 = np.exp(-(((xx / w - 0.24) ** 2) / 0.14 + ((yy / h - 0.35) ** 2) / 0.24))
    g2 = np.exp(-(((xx / w - 0.78) ** 2) / 0.16 + ((yy / h - 0.62) ** 2) / 0.28))
    leak = np.zeros((h, w, 3), dtype=np.float32)
    leak[:, :, 0] = 255.0 * (0.95 * g1 + 0.85 * g2)
    leak[:, :, 1] = 205.0 * (0.85 * g1 + 0.62 * g2)
    leak[:, :, 2] = 128.0 * (0.58 * g1 + 0.40 * g2)
    return np.clip(leak, 0.0, 255.0)


VIG_MASK = make_vignette_mask(W, VIEW_H)
LEAK_MAP = make_light_leak_map(W, VIEW_H)
_SHADOW_CACHE = {}

# 预计算午夜丝绒片头/片尾径向发光基场，避免逐帧 mgrid
_T_YY, _T_XX = np.mgrid[0:VIEW_H, 0:W].astype(np.float32)
TITLE_GLOW_BASE = np.exp(-(((_T_XX / W - 0.5) * 1.4) ** 2 + ((_T_YY / VIEW_H - 0.48) * 1.6) ** 2) * 2.2)

# 预生成 24 颗克制柔和的电影金色星尘光斑
RNG = np.random.default_rng(20260901)
MOTES = [
    {
        "x": float(RNG.uniform(0.05, 0.95)),
        "y": float(RNG.uniform(0.05, 0.95)),
        "vx": float(RNG.uniform(-0.004, 0.006)),
        "vy": float(RNG.uniform(-0.016, -0.006)),
        "r": float(RNG.uniform(2.0, 5.2)),
        "phase": float(RNG.uniform(0, math.tau)),
        "warm": bool(i % 3 != 0),
    }
    for i in range(24)
]


def crop_ken_burns(im, out_w, out_h, zoom, pan_x, pan_y, anchor_y=0.45):
    """高精度 Ken Burns 裁切缩放（确保人脸不被裁切）"""
    iw, ih = im.size
    target_ar = out_w / out_h
    src_ar = iw / ih
    if src_ar >= target_ar:
        base_h = ih
        base_w = ih * target_ar
    else:
        base_w = iw
        base_h = iw / target_ar

    cw = base_w / zoom
    ch = base_h / zoom
    cx = iw * 0.5 + pan_x * iw
    cy = ih * anchor_y + pan_y * ih
    x0 = max(0.0, min(iw - cw, cx - cw * 0.5))
    y0 = max(0.0, min(ih - ch, cy - ch * 0.5))
    cropped = im.crop((x0, y0, x0 + cw, y0 + ch))
    return cropped.resize((out_w, out_h), Image.Resampling.BILINEAR)


def paste_framed_card(canvas_pil, card_im, cx, cy, border_px=4):
    """在景深背景上贴入带柔影与暖金微边的电影相纸框"""
    cw, ch = card_im.size
    bw, bh = cw + border_px * 2, ch + border_px * 2
    x0 = int(cx - bw * 0.5)
    y0 = int(cy - bh * 0.5)

    # 柔和暗影衬底（按尺寸缓存，避免每帧重复高斯模糊）
    pad = 18
    key = (bw, bh)
    sh = _SHADOW_CACHE.get(key)
    if sh is None:
        sh = Image.new("RGBA", (bw + pad * 2, bh + pad * 2), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sh)
        sd.rounded_rectangle((pad, pad + 6, pad + bw, pad + bh + 6), radius=6, fill=(8, 4, 12, 145))
        sh = sh.filter(ImageFilter.GaussianBlur(radius=9))
        _SHADOW_CACHE[key] = sh
    canvas_pil.paste(sh, (x0 - pad, y0 - pad), sh)

    # 象牙暖金极细装裱边
    frame = Image.new("RGB", (bw, bh), (242, 232, 214))
    fd = ImageDraw.Draw(frame)
    fd.rectangle((0, 0, bw - 1, bh - 1), outline=(218, 184, 122), width=1)
    frame.paste(card_im, (border_px, border_px))
    canvas_pil.paste(frame, (x0, y0))


def prepare_scene_assets(sc):
    t = sc["type"]
    if t == "full":
        sc["_im"] = load_rgb(sc["img"], 1600)
    elif t == "portrait_solo":
        im = load_rgb(sc["img"], 1500)
        sc["_im"] = im
        sc["_bg"] = make_blurred_bg(im, W, VIEW_H, darken=0.38)
    elif t in ("diptych", "diptych_land"):
        im1 = load_rgb(sc["imgs"][0], 1300)
        im2 = load_rgb(sc["imgs"][1], 1300)
        sc["_im1"] = im1
        sc["_im2"] = im2
        sc["_bg"] = make_blurred_bg(im1, W, VIEW_H, darken=0.34)
    elif t == "journal":
        im = load_rgb(sc["img"], 1600)
        sc["_im"] = im
        sc["_bg"] = make_blurred_bg(im, W, VIEW_H, darken=0.34)


def render_viewport_rgb(sc, prog):
    """渲染单镜头 1280x604 电影有效画面（RGB uint8 ndarray）"""
    t = sc["type"]
    ep = ease_in_out(prog)

    if t in ("title", "end"):
        # 深邃午夜丝绒径向暖光星幕
        glow = TITLE_GLOW_BASE * (0.78 + 0.22 * math.sin(prog * math.pi))
        arr = np.zeros((VIEW_H, W, 3), dtype=np.float32)
        arr[:, :, 0] = 10 + 46 * glow
        arr[:, :, 1] = 8 + 30 * glow
        arr[:, :, 2] = 18 + 26 * glow
        img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
        draw = ImageDraw.Draw(img, "RGBA")

        # 淡入淡出系数
        fade_in = min(1.0, prog / 0.26)
        fade_out = min(1.0, (1.0 - prog) / 0.22) if t == "title" else min(1.0, (1.0 - prog) / 0.26)
        al = int(255 * ease_in_out(min(fade_in, fade_out)))
        drift_y = int((1.0 - ep) * 12) if t == "title" else int(-ep * 8)

        # 上方烫金细线与英文字标
        cx = W // 2
        cy = VIEW_H // 2 + drift_y
        line_w = int(160 * ease_in_out(min(1.0, prog / 0.35)))
        if line_w > 4:
            draw.line((cx - line_w, cy - 86, cx + line_w, cy - 86), fill=(238, 198, 120, int(al * 0.55)), width=1)
            draw.line((cx - line_w, cy + 90, cx + line_w, cy + 90), fill=(238, 198, 120, int(al * 0.45)), width=1)

        draw.text((cx, cy - 64), sc["kicker"], font=F_TITLE_EN, fill=(242, 206, 134, int(al * 0.90)), anchor="mm")
        main_font = F_TITLE_BIG if t == "title" else F_END_BIG
        draw.text((cx, cy - 4), sc["title"], font=main_font, fill=(255, 245, 226, al), anchor="mm")
        sub_al = int(255 * ease_in_out(min(1.0, max(0.0, (prog - 0.16) / 0.28))) * fade_out)
        sub_font = F_TITLE_SUB if t == "title" else F_END_SUB
        draw.text((cx, cy + 54), sc["sub"], font=sub_font, fill=(246, 220, 168, int(sub_al * 0.92)), anchor="mm")
        return np.asarray(img, dtype=np.uint8)

    if t == "full":
        z0, z1 = sc.get("zoom", (1.01, 1.09))
        px, py = sc.get("pan", (0.0, 0.0))
        zoom = z0 + (z1 - z0) * ep
        cur_px = -px * 0.5 + px * ep
        cur_py = -py * 0.5 + py * ep
        frame = crop_ken_burns(sc["_im"], W, VIEW_H, zoom, cur_px, cur_py, sc.get("anchor_y", 0.45))
        return np.asarray(frame, dtype=np.uint8)

    if t == "portrait_solo":
        bg_arr = sc["_bg"]
        bh, bw = bg_arr.shape[:2]
        off_x = int((bw - W) * (0.25 + 0.5 * ep))
        off_y = (bh - VIEW_H) // 2
        canvas = Image.fromarray(bg_arr[off_y:off_y + VIEW_H, off_x:off_x + W].copy())

        card_h = VIEW_H - 46
        card_w = int(card_h * 0.75)
        zoom = 1.01 + 0.065 * ep
        px, py = sc.get("pan", (0.0, 0.0))
        card = crop_ken_burns(sc["_im"], card_w, card_h, zoom, px * (ep - 0.5), py * (ep - 0.5), anchor_y=0.40)
        cx = W * 0.5 + (ep - 0.5) * 16
        cy = VIEW_H * 0.5
        paste_framed_card(canvas, card, cx, cy, border_px=5)
        return np.asarray(canvas, dtype=np.uint8)

    if t in ("diptych", "diptych_land"):
        bg_arr = sc["_bg"]
        bh, bw = bg_arr.shape[:2]
        off_x = int((bw - W) * (0.20 + 0.6 * ep))
        off_y = (bh - VIEW_H) // 2
        canvas = Image.fromarray(bg_arr[off_y:off_y + VIEW_H, off_x:off_x + W].copy())

        if t == "diptych":
            card_h = VIEW_H - 58
            card_w = int(card_h * 0.75)
            gap = 42
        else:
            card_w = 540
            card_h = int(card_w * 0.75)
            gap = 38

        z1 = 1.01 + 0.06 * ep
        z2 = 1.07 - 0.06 * ep
        c1 = crop_ken_burns(sc["_im1"], card_w, card_h, z1, 0.0, -0.01 * ep, anchor_y=0.40)
        c2 = crop_ken_burns(sc["_im2"], card_w, card_h, z2, 0.0, 0.01 * ep, anchor_y=0.40)

        shift = (ep - 0.5) * 16
        paste_framed_card(canvas, c1, W * 0.5 - card_w * 0.5 - gap * 0.5, VIEW_H * 0.5 - shift * 0.65, border_px=4)
        paste_framed_card(canvas, c2, W * 0.5 + card_w * 0.5 + gap * 0.5, VIEW_H * 0.5 + shift * 0.65, border_px=4)
        return np.asarray(canvas, dtype=np.uint8)

    if t == "journal":
        bg_arr = sc["_bg"]
        bh, bw = bg_arr.shape[:2]
        off_x = int((bw - W) * (0.25 + 0.5 * ep))
        off_y = (bh - VIEW_H) // 2
        canvas = Image.fromarray(bg_arr[off_y:off_y + VIEW_H, off_x:off_x + W].copy())

        im = sc["_im"]
        ar = im.width / im.height
        max_h = VIEW_H - 38
        max_w = W - 120
        if max_w / max_h > ar:
            card_h = max_h
            card_w = int(card_h * ar)
        else:
            card_w = max_w
            card_h = int(card_w / ar)

        # 尼泊尔手账本绝不裁剪原图字迹，仅极轻柔 1.00 -> 1.045 呼吸推进
        zoom = 1.00 + 0.045 * ep
        card = crop_ken_burns(im, card_w, card_h, zoom, 0.0, 0.0, anchor_y=0.50)
        paste_framed_card(canvas, card, W * 0.5, VIEW_H * 0.5, border_px=5)
        return np.asarray(canvas, dtype=np.uint8)

    return np.zeros((VIEW_H, W, 3), dtype=np.uint8)


def render_bars_overlay(kicker, sub, alpha_k, alpha_s):
    """生成上下电影黑边内的精致双语字幕与章节时间戳（100% 不遮画面）"""
    top = Image.new("RGB", (W, BAR_H), (9, 7, 13))
    bot = Image.new("RGB", (W, BAR_H), (9, 7, 13))
    td = ImageDraw.Draw(top, "RGBA")
    bd = ImageDraw.Draw(bot, "RGBA")

    # 极细香槟金影院银幕描边线
    td.line((0, BAR_H - 1, W, BAR_H - 1), fill=(214, 178, 108, 62), width=1)
    bd.line((0, 0, W, 0), fill=(214, 178, 108, 62), width=1)

    if kicker and alpha_k > 0.02:
        a = int(220 * alpha_k)
        td.text((W // 2, BAR_H // 2), kicker, font=F_DATE_ZH, fill=(238, 204, 138, a), anchor="mm")

    if sub and alpha_s > 0.02:
        a = int(245 * alpha_s)
        font = F_SUB_POEM if ("「" in sub or "♥" in sub) else F_SUB_ZH
        bd.text((W // 2, BAR_H // 2), sub, font=font, fill=(252, 244, 228, a), anchor="mm")

    return np.asarray(top, dtype=np.uint8), np.asarray(bot, dtype=np.uint8)


def overlay_motes(view_arr, global_t):
    """叠加 24 颗细腻漂浮金色微尘光斑（纯 NumPy 局部块加亮，高速且零锯齿）"""
    out = view_arr.astype(np.float32)
    # 柔和胶片暗角 + 极轻暖色高光统一影调
    out *= VIG_MASK
    out[:, :, 0] *= 1.025
    out[:, :, 2] *= 0.965

    for m in MOTES:
        mx = ((m["x"] + m["vx"] * global_t + math.sin(global_t * 0.45 + m["phase"]) * 0.012) % 1.0) * W
        my = ((m["y"] + m["vy"] * global_t) % 1.0) * VIEW_H
        tw = 0.32 + 0.68 * (0.5 + 0.5 * math.sin(global_t * 1.9 + m["phase"]))
        al = 0.24 * tw
        rad = int(math.ceil(m["r"] * 2.4))
        x0 = max(0, int(mx) - rad)
        x1 = min(W, int(mx) + rad + 1)
        y0 = max(0, int(my) - rad)
        y1 = min(VIEW_H, int(my) + rad + 1)
        if x1 <= x0 or y1 <= y0:
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        d2 = ((xx - mx) ** 2 + (yy - my) ** 2) / (m["r"] * m["r"] * 1.35)
        g = np.exp(-d2)[:, :, None] * al
        col = np.array([255.0, 224.0, 152.0], dtype=np.float32) if m["warm"] else np.array([255.0, 210.0, 228.0], dtype=np.float32)
        out[y0:y1, x0:x1] += g * col

    return np.clip(out, 0, 255).astype(np.uint8)


def build_poster(total_dur):
    """生成私人影院未播状态高清宽银幕海报（video/our-2026-film-poster.webp）"""
    im = load_rgb("images/together.jpg", 1600)
    view = crop_ken_burns(im, W, VIEW_H, 1.04, 0.0, -0.01, anchor_y=0.40)
    view_arr = overlay_motes(np.asarray(view, dtype=np.uint8), 3.6)

    # 底部柔和电影海报渐变，使中心播放按钮与片名极具质感
    yy = np.linspace(0.0, 1.0, VIEW_H, dtype=np.float32)[:, None, None]
    scrim = np.clip((yy - 0.35) / 0.65, 0.0, 1.0) * 0.56
    view_arr = np.clip(view_arr.astype(np.float32) * (1.0 - scrim) + np.array([10, 7, 15], dtype=np.float32) * scrim, 0, 255).astype(np.uint8)

    mm, ss = divmod(int(round(total_dur)), 60)
    top_bar, bot_bar = render_bars_overlay(
        f"PRIVATE SCREENING  ·  2026.02.28 — 2026.12.31  ·  {mm:02d}:{ss:02d}",
        "「 谢谢你，把 2026 过成了我最喜欢的电影 」",
        0.95, 0.95
    )
    full = np.vstack([top_bar, view_arr, bot_bar])
    Image.fromarray(full).save(OUT_POSTER, "WEBP", quality=88, method=6)
    print(f"Poster generated: {OUT_POSTER} ({os.path.getsize(OUT_POSTER)//1024} KB)")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    t0 = time.time()
    print("Loading and grading selected photos + Nepal journal spreads...")
    for sc in SCENES:
        prepare_scene_assets(sc)

    # 计算每个镜头在全局时间轴上的起止时间（带 TRANS_DUR 重叠交叉溶画）
    timeline = []
    cur = 0.0
    for idx, sc in enumerate(SCENES):
        start = cur
        end = start + sc["dur"]
        timeline.append((start, end, sc))
        cur = end - (TRANS_DUR if idx < len(SCENES) - 1 else 0.0)
    total_dur = timeline[-1][1]
    total_frames = int(round(total_dur * FPS))
    print(f"Total film duration: {total_dur:.2f}s ({total_frames} frames @ {FPS}fps)")
    for idx, (st, en, sc) in enumerate(timeline):
        print(f"  [{idx:02d}] {st:5.2f}s -> {en:5.2f}s  ({sc['type']:13s}) {sc.get('kicker') or sc.get('title','')}")

    build_poster(total_dur)

    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    fade_out_start = max(0.0, total_dur - 3.6)
    af = f"afade=t=in:st=0:d=2.2,afade=t=out:st={fade_out_start:.2f}:d=3.6,volume=0.92"

    cmd = [
        ffmpeg_exe, "-y",
        "-loglevel", "warning",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}",
        "-r", str(FPS),
        "-i", "-",
        "-i", AUDIO_SRC,
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-t", f"{total_dur:.3f}",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "20",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        "-af", af,
        "-c:a", "aac",
        "-b:a", "160k",
        "-shortest",
        OUT_MP4,
    ]

    log_path = os.path.join(OUT_DIR, "_ffmpeg.log")
    log_f = open(log_path, "wb")
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=log_f)
    assert proc.stdin is not None

    try:
        for f_idx in range(total_frames):
            gt = f_idx / FPS
            # 找出当前活跃的 1 或 2 个镜头
            active = []
            for start, end, sc in timeline:
                if start <= gt < end or (f_idx == total_frames - 1 and gt <= end + 0.05 and sc is timeline[-1][2]):
                    active.append((start, end, sc))

            if len(active) == 1:
                s0, e0, sc0 = active[0]
                p0 = max(0.0, min(1.0, (gt - s0) / max(0.01, e0 - s0)))
                view = render_viewport_rgb(sc0, p0)
                if sc0["type"] in ("title", "end"):
                    kicker, sub, ak, asub = "", "", 0.0, 0.0
                else:
                    kicker, sub = sc0.get("kicker", ""), sc0.get("sub", "")
                    fade = min(1.0, (gt - s0) / 0.55, (e0 - gt) / 0.55)
                    ak = ease_in_out(fade)
                    asub = ease_in_out(min(1.0, max(0.0, (gt - s0 - 0.12) / 0.55), (e0 - gt) / 0.55))
            else:
                (s0, e0, sc0), (s1, e1, sc1) = active[0], active[1]
                p0 = max(0.0, min(1.0, (gt - s0) / max(0.01, e0 - s0)))
                p1 = max(0.0, min(1.0, (gt - s1) / max(0.01, e1 - s1)))
                v0 = render_viewport_rgb(sc0, p0).astype(np.float32)
                v1 = render_viewport_rgb(sc1, p1).astype(np.float32)
                blend = ease_in_out((gt - s1) / max(0.01, e0 - s1))
                # 暖金电影漏光交叉溶画转场（中段轻轻涌出琥珀柔光）
                leak_amp = math.sin(blend * math.pi) * 0.24
                mixed = v0 * (1.0 - blend) + v1 * blend + LEAK_MAP * leak_amp
                view = np.clip(mixed, 0, 255).astype(np.uint8)

                if blend < 0.5:
                    kicker = "" if sc0["type"] in ("title", "end") else sc0.get("kicker", "")
                    sub = "" if sc0["type"] in ("title", "end") else sc0.get("sub", "")
                    ak = asub = max(0.0, 1.0 - blend * 2.0)
                else:
                    kicker = "" if sc1["type"] in ("title", "end") else sc1.get("kicker", "")
                    sub = "" if sc1["type"] in ("title", "end") else sc1.get("sub", "")
                    ak = asub = max(0.0, (blend - 0.5) * 2.0)

            # 叠加星尘与胶片暖调暗角
            view = overlay_motes(view, gt)

            # 片头 0.8s 柔和黑场淡入，片尾 1.4s 柔和黑场淡出
            if gt < 0.8:
                k = ease_in_out(gt / 0.8)
                view = (view.astype(np.float32) * k).astype(np.uint8)
            elif gt > total_dur - 1.4:
                k = ease_in_out((total_dur - gt) / 1.4)
                view = (view.astype(np.float32) * k).astype(np.uint8)
                ak *= k
                asub *= k

            top_bar, bot_bar = render_bars_overlay(kicker, sub, ak, asub)
            frame_rgb = np.vstack([top_bar, view, bot_bar])
            proc.stdin.write(frame_rgb.tobytes())

            if (f_idx + 1) % 240 == 0 or f_idx == total_frames - 1:
                elapsed = time.time() - t0
                pct = (f_idx + 1) * 100.0 / total_frames
                print(f"Rendered {f_idx + 1}/{total_frames} frames ({pct:.1f}%) in {elapsed:.1f}s", flush=True)
    finally:
        proc.stdin.close()
        rc = proc.wait()
        log_f.close()

    stderr_out = open(log_path, "r", encoding="utf-8", errors="ignore").read()
    try:
        os.remove(log_path)
    except OSError:
        pass
    if rc != 0:
        print("FFmpeg failed:", stderr_out[-1200:])
        sys.exit(rc)

    mb = os.path.getsize(OUT_MP4) / (1024 * 1024)
    print(f"SUCCESS: {OUT_MP4} ({mb:.2f} MB) built in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
