#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Quet thu muc assets/ va sinh file js/02b-assets-manifest.js tu dong.
Chay cuc bo:  python tools/gen_assets_manifest.py
GitHub Actions tu chay moi khi ban them / thay / doi ten / xoa anh trong assets/.
"""
import hashlib
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets"
OUT_FILE = ROOT / "js" / "02b-assets-manifest.js"

# Ten thu muc con trong assets/ (sua neu ban dat ten khac)
CATEGORIES = ("cabin", "floor", "ceiling", "handrail", "motor")
EXTS = {".webp", ".jpg", ".jpeg", ".png", ".avif", ".gif"}


def natural_key(text: str):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", text)]


def file_hash8(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()[:8]


def scan_category(cat: str):
    folder = ASSETS_DIR / cat
    if not folder.is_dir():
        return []
    items = []
    seen = {}
    for p in folder.iterdir():
        if not p.is_file() or p.suffix.lower() not in EXTS or p.name.startswith("."):
            continue
        code = unicodedata.normalize("NFC", p.stem).strip()
        items.append({
            "code": code,
            "file": f"assets/{cat}/{p.name}",
            "v": file_hash8(p),
        })
        seen[code] = seen.get(code, 0) + 1
    items.sort(key=lambda x: natural_key(x["code"]))
    dups = [k for k, v in seen.items() if v > 1]
    if dups:
        print(f"CANH BAO trung ten model trong assets/{cat}/: {', '.join(dups)}")
    return items


def main():
    manifest = {cat: scan_category(cat) for cat in CATEGORIES}
    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    content = (
        "/* AUTO-GENERATED boi tools/gen_assets_manifest.py - KHONG SUA TAY */\n"
        "const ASSET_MANIFEST = "
        + json.dumps(manifest, ensure_ascii=False, indent=2)
        + ";\n"
    )
    old = OUT_FILE.read_text(encoding="utf-8") if OUT_FILE.exists() else None
    if old != content:
        OUT_FILE.write_text(content, encoding="utf-8", newline="\n")
        total = sum(len(v) for v in manifest.values())
        print(f"Da cap nhat {OUT_FILE.relative_to(ROOT)} ({total} anh)")
    else:
        print("Khong co thay doi anh moi.")


if __name__ == "__main__":
    main()
