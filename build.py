#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build.py - công cụ duy nhất bạn cần chạy sau mỗi lần chỉnh sửa.

    python build.py            ghép 1 file + cập nhật INDEX.md + kiểm tra cú pháp JS
    python build.py --verify   như trên, và so sánh hash với file gốc (chỉ có ý nghĩa
                               ngay sau khi tách, khi chưa chỉnh sửa gì)
    python build.py --serve    chạy server cục bộ http://localhost:8000 để xem bản dev

Đầu vào : index.html (bản dev) + css/*.css + js/*.js
Đầu ra  : dist/bang_tu_van.html (1 file duy nhất, gửi/in/đưa lên GitHub Pages)
          INDEX.md (bản đồ hàm -> file, TỰ SINH, không sửa tay)
"""
import hashlib
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT_NAME = "bang_tu_van.html"
ORIGINAL = ROOT / "tools" / "_original.html"
MAX_LINES = 500  # cảnh báo nếu file vượt ngưỡng này

CSS_OPEN, CSS_CLOSE = "<!-- BUILD:CSS-START", "<!-- BUILD:CSS-END"
JS_OPEN, JS_CLOSE = "<!-- BUILD:JS-START", "<!-- BUILD:JS-END"

# Mô tả từng file - dùng để sinh INDEX.md. Thêm file mới thì thêm 1 dòng ở đây.
DESC = {
    "01-base.css": "Biến màu :root, topbar, nút bấm",
    "02-layout.css": "Khung app, banner công ty, thanh phương án, nav mục, card + lưới 12 cột",
    "03-form.css": "Ô nhập, radio/checkbox, chip, hộp ghi chú, OH/PIT, motor, gallery model, zoom giữ",
    "04-modal.css": "Modal, toast",
    "05-preview-print.css": "Giao diện xem trước + in A4",
    "06-cad-live.css": "Khung CAD 2D live",
    "07-responsive-print.css": "Responsive + @media print",
    "08-cad-tabs.css": "Tab CAD, theme sáng/tối, modal zoom CAD",
    "09-validation.css": "Thanh cảnh báo, ký hiệu ▲ khi in, modal so sánh",
    "10-laptop-zoom.css": "Tối ưu laptop <=1366px, zoom preview, trang 3/3 CAD",
    "01-data-logo.js": "Logo base64 (1 dòng rất dài - KHÔNG MỞ ĐỌC)",
    "02-data-catalog.js": "Danh sách nhân sự, tải trọng, tốc độ, cửa, motor, ray, model cabin/sàn/trần/tay vịn",
    "02a-data-motors.js": "Bảng dữ liệu 305 cấu hình động cơ (hãng, tải, tốc độ, mã, kW, biến tần, cáp tải)",
    "02b-assets-manifest.js": "Danh sách ảnh tự sinh từ thư mục assets/ (GitHub Actions cập nhật)",
    "02c-assets-loader.js": "Bộ nạp ảnh thật từ GitHub + fallback SVG khi chưa có ảnh",
    "03-state.js": "State mặc định, kho đa phương án",
    "04-rules-calc.js": "QCVN 02:2019, kiểm diện tích cabin, mã thang, tính toán cáp/số tầng  <- SỬA TIÊU CHUẨN Ở ĐÂY",
    "05-thumbs-svg.js": "Ảnh thumbnail SVG cho catalog",
    "06a-cad-shaft-types.js": "Kiểu vẽ kết cấu hố: BTCT, BT tường gạch, thép chấn, nhôm định hình, thép hình (mặt bằng + mặt đứng)",
    "06-cad-svg.js": "Vẽ bản vẽ CAD mặt bằng / mặt đứng bằng SVG",
    "07-validation.js": "Thanh cảnh báo, popover, so sánh phương án",
    "08-ui-form.js": "Dropdown, gắn sự kiện input, render động, gallery",
    "09-options-templates.js": "Quản lý phương án 01/02/..., mẫu cấu hình, localStorage",
    "10-print.js": "Dựng trang xem trước và in A4",
    "11-utils-boot.js": "Modal, Google Maps, toast, khởi động app",
}


def read(p):
    return p.read_text(encoding="utf-8")


def find_block(lines, open_tag, close_tag):
    s = next(i for i, l in enumerate(lines) if open_tag in l)
    e = next(i for i, l in enumerate(lines) if close_tag in l)
    return s, e


def parse_refs(lines, s, e, attr):
    out = []
    for l in lines[s + 1:e]:
        m = re.search(attr + r'="([^"]+)"', l)
        if m:
            out.append(m.group(1))
    return out


def build_single_file():
    lines = read(ROOT / "index.html").replace("\r\n", "\n").replace("\r", "\n").split("\n")

    cs, ce = find_block(lines, CSS_OPEN, CSS_CLOSE)
    css_refs = parse_refs(lines, cs, ce, "href")
    css_text = "\n".join(
        read(ROOT / r).replace("\r\n", "\n").replace("\r", "\n").rstrip("\n")
        for r in css_refs
    )

    js_s, js_e = find_block(lines, JS_OPEN, JS_CLOSE)
    js_refs = parse_refs(lines, js_s, js_e, "src")
    js_text = "\n".join(
        read(ROOT / r).replace("\r\n", "\n").replace("\r", "\n").rstrip("\n")
        for r in js_refs
    )

    css_lines = css_text.split("\n") if css_text else []
    js_lines = js_text.split("\n") if js_text else []
    css_block = ["  <style>"] + css_lines + ["  </style>"]
    js_block = ["  <script>"] + js_lines + ["  </script>"]

    # thay khối JS trước (nằm sau) để không lệch chỉ số khối CSS
    new = lines[:js_s] + js_block + lines[js_e + 1:]
    new = new[:cs] + css_block + new[ce + 1:]
    html = "\n".join(new)

    out = ROOT / "dist" / OUT_NAME
    out.parent.mkdir(exist_ok=True)
    out.write_text(html, encoding="utf-8", newline="")
    return out, html, css_refs, js_refs, js_text


def make_index(css_refs, js_refs):
    md = ["# INDEX - Bản đồ mã nguồn FUJIALPHA",
          "",
          "> File này TỰ SINH bởi `python build.py`. Không sửa tay.",
          "> Quy tắc: tìm hạng mục cần sửa trong bảng dưới -> chỉ mở ĐÚNG file đó.",
          "> Không bao giờ mở `js/01-data-logo.js` (logo base64).",
          "",
          "## JavaScript (nạp theo thứ tự này; const/let dùng chung toàn cục)",
          ""]
    for r in js_refs:
        p = ROOT / r
        text = read(p)
        n = text.count("\n")
        name = p.name
        md.append(f"### `{r}` ({n} dòng) - {DESC.get(name, '')}")
        if name == "01-data-logo.js":
            md += ["- (không liệt kê)", ""]
            continue
        items = []
        for i, l in enumerate(text.split("\n"), 1):
            m = re.match(r"\s{4}(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(", l)
            if m:
                items.append(f"`{m.group(1)}()` :{i}")
                continue
            m = re.match(r"\s{4}(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=", l)
            if m:
                items.append(f"`{m.group(1)}` :{i}")
        md.append("- " + (" · ".join(items) if items else "(không có khai báo cấp cao)"))
        md.append("")
    md += ["## CSS (nạp theo thứ tự này; thứ tự quyết định cascade, KHÔNG đổi thứ tự)", ""]
    for r in css_refs:
        p = ROOT / r
        text = read(p)
        n = text.count("\n")
        md.append(f"### `{r}` ({n} dòng) - {DESC.get(p.name, '')}")
        heads = []
        for i, l in enumerate(text.split("\n"), 1):
            m = re.match(r"\s*/\*\s*=*\s*(.+?)\s*=*\s*\*/\s*$", l)
            if m:
                heads.append(f"{m.group(1)[:60]} :{i}")
        md.append("- " + (" · ".join(heads) if heads else "(không có tiêu đề mục)"))
        md.append("")
    md += ["## Bảng nhanh: yêu cầu -> file cần mở", "",
           "| Yêu cầu | Mở file |", "|---|---|",
           "| Thêm/sửa quy chuẩn, kiểm OH/PIT/phòng máy | `js/04-rules-calc.js` |",
           "| Thêm tải trọng, tốc độ, motor, ray, model | `js/02-data-catalog.js` |",
           "| Thêm/xóa nhân sự | `js/02-data-catalog.js` |",
           "| Đổi cấu trúc dữ liệu 1 phương án | `js/03-state.js` (nhớ nâng key `_v5` -> `_v6`) |",
           "| Sửa bản vẽ CAD (bố cục, kích thước) | `js/06-cad-svg.js` + `css/06-cad-live.css`, `css/08-cad-tabs.css` |",
           "| Sửa hình kết cấu hố (BTCT, gạch, thép chấn, nhôm, thép hình) | `js/06a-cad-shaft-types.js` (màu: `js/05-thumbs-svg.js`) |",
           "| Sửa cảnh báo / so sánh | `js/07-validation.js` + `css/09-validation.css` |",
           "| Sửa form nhập, dropdown | `js/08-ui-form.js` + `css/03-form.css` |",
           "| Sửa mẫu cấu hình, lưu nháp | `js/09-options-templates.js` |",
           "| Sửa bản in A4 | `js/10-print.js` + `css/05-preview-print.css`, `css/07-responsive-print.css` |",
           "| Đổi màu, font, nút | `css/01-base.css` |",
           "| Đổi bố cục khung, lưới | `css/02-layout.css` |",
           "| Thêm/bớt ô trong 6 mục form | `index.html` (đúng section cần sửa) |",
           ""]
    (ROOT / "INDEX.md").write_text("\n".join(md), encoding="utf-8")


def size_warnings(css_refs, js_refs):
    for r in css_refs + js_refs:
        if r.endswith("01-data-logo.js"):
            continue
        n = read(ROOT / r).count("\n")
        if n > MAX_LINES:
            print(f"  ! {r} có {n} dòng (> {MAX_LINES}) - cân nhắc tách tiếp")


def syntax_check(js_refs):
    node = shutil.which("node")
    if not node:
        print("  (bỏ qua kiểm cú pháp JS: máy chưa cài Node.js)")
        return True
    ok = True
    for r in js_refs:
        res = subprocess.run([node, "--check", str(ROOT / r)], capture_output=True, text=True)
        if res.returncode != 0:
            ok = False
            print(f"  X LỖI CÚ PHÁP {r}:\n{res.stderr.strip()[:600]}")
    if ok:
        print("  OK cú pháp JS: tất cả file hợp lệ")
    return ok


def syntax_check_bundle(js_text):
    node = shutil.which("node")
    if not node:
        return True
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tf:
        tf.write(js_text)
        tmp_path = Path(tf.name)
    try:
        res = subprocess.run([node, "--check", str(tmp_path)], capture_output=True, text=True)
        if res.returncode != 0:
            print(f"  X LỖI CÚ PHÁP BẢN GHÉP:\n{res.stderr.strip()[:600]}")
            return False
        print("  OK cú pháp JS: bản ghép hợp lệ")
        return True
    finally:
        tmp_path.unlink(missing_ok=True)


def sha(s):
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def main():
    if "--serve" in sys.argv:
        import http.server
        import socketserver
        import os
        os.chdir(ROOT)
        print("Mở http://localhost:8000/index.html  (Ctrl+C để dừng)")
        with socketserver.TCPServer(("", 8000), http.server.SimpleHTTPRequestHandler) as s:
            s.serve_forever()
        return

    out, html, css_refs, js_refs, js_text = build_single_file()
    print(f"Đã ghép: {out.relative_to(ROOT)}  ({len(html.encode('utf-8')) / 1024:.0f} KB)")
    make_index(css_refs, js_refs)
    print("Đã cập nhật: INDEX.md")
    size_warnings(css_refs, js_refs)
    ok = syntax_check(js_refs) and syntax_check_bundle(js_text)

    if "--verify" in sys.argv and ORIGINAL.exists():
        a, b = sha(html), sha(read(ORIGINAL))
        print("  SHA256 bản ghép :", a)
        print("  SHA256 file gốc :", b)
        print("  => KHỚP 100%, không đổi ký tự nào" if a == b else "  => KHÁC file gốc")
        if a != b:
            sys.exit(2)
    if not ok:
        sys.exit(1)


if __name__ == "__main__":
    main()
