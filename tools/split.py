#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
split.py - CHỈ CHẠY 1 LẦN: cắt file monolith thành css/ + js/ + index.html.

Cách dùng:
    python tools/split.py tools/_original.html

Nguyên tắc: cắt theo số dòng, KHÔNG sửa ký tự nào. Thứ tự các file được giữ
nguyên như file gốc (quan trọng với CSS cascade và thứ tự khai báo const/let).
Sau khi cắt, chạy `python build.py` để ghép lại và so hash với bản gốc.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# (tên file, dòng bắt đầu, dòng kết thúc) - đánh số dòng từ 1, gồm cả hai đầu
CSS_PARTS = [
    ("01-base.css",             8,  157),   # :root, topbar, buttons
    ("02-layout.css",         158,  494),   # workspace, banner, option bar, subnav, card grid
    ("03-form.css",           495,  933),   # form fields, pills, chips, OH/PIT, motor, gallery, zoom
    ("04-modal.css",          934, 1014),   # modal, toast
    ("05-preview-print.css", 1015, 1222),   # preview + print A4
    ("06-cad-live.css",      1223, 1270),   # CAD 2D live
    ("07-responsive-print.css", 1271, 1310),# responsive + print media
    ("08-cad-tabs.css",      1311, 1409),   # CAD tabs, theme, zoom modal
    ("09-validation.css",    1410, 1587),   # validation bar, print warning, compare modal
    ("10-laptop-zoom.css",   1588, 1751),   # laptop <=1366, preview zoom, page 3/3
]

JS_PARTS = [
    ("01-data-logo.js",       2900, 2903),  # logo base64 (KHÔNG BAO GIỜ MỞ ĐỌC)
    ("02-data-catalog.js",    2904, 3031),  # nhân sự, tải, tốc độ, motor, ray, model
    ("03-state.js",           3032, 3177),  # default state, multi-option store
    ("04-rules-calc.js",      3178, 3523),  # QCVN, diện tích cabin, mã thang, tính toán
    ("05-thumbs-svg.js",      3524, 3665),  # thumbnail SVG catalog
    ("06-cad-svg.js",         3666, 4100),  # bản vẽ CAD mặt bằng / mặt đứng
    ("07-validation.js",      4101, 4365),  # cảnh báo, popover, so sánh phương án
    ("08-ui-form.js",         4366, 4813),  # zoom giữ, dropdown, bind input, render động
    ("09-options-templates.js", 4814, 5043),# quản lý phương án, mẫu, localStorage
    ("10-print.js",           5044, 5400),  # preview + in A4
    ("11-utils-boot.js",      5401, 5559),  # modal, maps, toast, bootstrap
]

CSS_BLOCK_OPEN = "  <!-- BUILD:CSS-START (build.py thay khối này bằng <style> khi ghép 1 file) -->"
CSS_BLOCK_CLOSE = "  <!-- BUILD:CSS-END -->"
JS_BLOCK_OPEN = "  <!-- BUILD:JS-START (build.py thay khối này bằng <script> khi ghép 1 file) -->"
JS_BLOCK_CLOSE = "  <!-- BUILD:JS-END -->"


def main():
    src = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "tools" / "_original.html")
    lines = src.read_text(encoding="utf-8").split("\n")

    # Kiểm tra các mốc cấu trúc trước khi cắt
    assert lines[6].strip() == "<style>", "dòng 7 phải là <style>"
    assert lines[1751].strip() == "</style>", "dòng 1752 phải là </style>"
    assert lines[2898].strip() == "<script>", "dòng 2899 phải là <script>"
    assert lines[5559].strip() == "</script>", "dòng 5560 phải là </script>"

    (ROOT / "css").mkdir(exist_ok=True)
    (ROOT / "js").mkdir(exist_ok=True)

    def cut(parts, folder):
        for name, a, b in parts:
            text = "\n".join(lines[a - 1:b]) + "\n"
            (ROOT / folder / name).write_text(text, encoding="utf-8", newline="")
            print(f"  {folder}/{name:28s} dòng {a:>4}-{b:<4} ({b - a + 1} dòng)")

    cut(CSS_PARTS, "css")
    cut(JS_PARTS, "js")

    # index.html (bản dev): giữ nguyên phần HTML, thay <style> và <script> bằng link
    head = lines[0:6]          # dòng 1-6
    mid = lines[1752:2898]     # dòng 1753-2898: </head> ... toast
    tail = lines[5560:]        # dòng 5561-hết: </body></html>

    css_links = [f'  <link rel="stylesheet" href="css/{n}" />' for n, _, _ in CSS_PARTS]
    js_links = [f'  <script src="js/{n}"></script>' for n, _, _ in JS_PARTS]

    out = (head + [CSS_BLOCK_OPEN] + css_links + [CSS_BLOCK_CLOSE] + mid
           + [JS_BLOCK_OPEN] + js_links + [JS_BLOCK_CLOSE] + tail)
    (ROOT / "index.html").write_text("\n".join(out), encoding="utf-8", newline="")
    print("  index.html (bản dev, link tới css/ và js/)")


if __name__ == "__main__":
    main()
