# python tools/find.py evaluateQCVN
# Tìm một chuỗi trong toàn bộ css/js/index.html (bỏ qua file logo) mà không cần mở file.
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
key = sys.argv[1]
files = sorted(list((ROOT / "js").glob("*.js")) + list((ROOT / "css").glob("*.css"))) + [ROOT / "index.html"]
for f in files:
    if f.name == "01-data-logo.js":
        continue
    for i, line in enumerate(f.read_text(encoding="utf-8").split("\n"), 1):
        if key in line:
            print(f"{f.relative_to(ROOT)}:{i}: {line.strip()[:120]}")
