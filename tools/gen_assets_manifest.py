#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets"  # Đổi nếu thư mục ảnh trên GitHub có tên khác
EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}
ALIASES = {
    "cabin": "cabin", "carbin": "cabin",
    "floor": "floor", "san": "floor",
    "ceiling": "ceiling", "tran": "ceiling",
    "handrail": "handrail", "tayvin": "handrail", "tay_vin": "handrail",
    "motor": "motor", "dongco": "motor", "dong_co": "motor",
}

def main():
    data = {k: [] for k in ("cabin", "floor", "ceiling", "handrail", "motor")}
    if ASSETS_DIR.exists():
        for sub in sorted(ASSETS_DIR.iterdir()):
            if not sub.is_dir():
                continue
            key = ALIASES.get(sub.name.lower())
            if not key:
                continue
            files = sorted(
                p.relative_to(ROOT).as_posix()
                for p in sub.rglob("*")
                if p.is_file() and p.suffix.lower() in EXTS
            )
            data[key].extend(files)
    out = ROOT / "js" / "02b-assets-manifest.js"
    out.write_text(
        "/* TỰ SINH bởi tools/gen_assets_manifest.py — không sửa tay */\n"
        "window.ASSETS_MANIFEST = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print("Updated", out, {k: len(v) for k, v in data.items()})

if __name__ == "__main__":
    main()
