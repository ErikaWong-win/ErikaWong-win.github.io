"""给 config 里引用但 images/thumbs/ 缺失的图片补 400px 缩略图（一次性脚本，可重复运行）。"""
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
IMAGES = ROOT / "images"
THUMBS = IMAGES / "thumbs"
CONFIG = ROOT / "js" / "config.js"


def referenced_images():
    text = CONFIG.read_text(encoding="utf-8")
    return sorted({m.strip('"') for m in re.findall(r'"images/[^"]+"', text)})


def main():
    THUMBS.mkdir(parents=True, exist_ok=True)
    existing = {p.name for p in THUMBS.iterdir() if p.is_file()}
    made = 0
    for rel in referenced_images():
        if rel.startswith("images/thumbs/"):
            continue
        name = rel.split("/")[-1]
        if name in existing:
            continue
        src = IMAGES / name
        if not src.is_file():
            print(f"skip (missing source): {rel}")
            continue
        try:
            with Image.open(src) as img:
                img = ImageOps.exif_transpose(img)
                if img.mode not in ("RGB", "L"):
                    img = img.convert("RGB")
                img.thumbnail((400, 400), Image.LANCZOS)
                out = THUMBS / (Path(name).stem + ".jpg")
                img.save(out, "JPEG", quality=85, optimize=True)
            made += 1
            print(f"ok: {name} -> {out.name}")
        except Exception as exc:  # noqa: BLE001
            print(f"fail: {rel}: {exc}")
    print(json.dumps({"made": made, "thumbs_total": len(list(THUMBS.iterdir()))}, ensure_ascii=False))


if __name__ == "__main__":
    sys.exit(main())
