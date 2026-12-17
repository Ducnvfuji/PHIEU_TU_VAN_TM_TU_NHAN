# HƯỚNG DẪN LƯU TRỮ VÀ XỬ LÝ TRÊN PYTHON - FUJIALPHA

## 1. Nguyên lý

- **Lúc sửa:** làm việc trên nhiều file nhỏ (`css/`, `js/`), mỗi yêu cầu chỉ mở 1 file.
- **Lúc giao hàng:** `build.py` ghép lại thành **1 file duy nhất** `dist/bang_tu_van.html`.
- **`INDEX.md`** là bản đồ tự sinh: hàm nào nằm ở file nào, dòng bao nhiêu.
- `build.py` chỉ dùng thư viện chuẩn của Python, **không cần cài thêm gói nào**.

## 2. Cấu trúc thư mục

```
fujialpha/
├─ index.html          Bản DEV: khung HTML 6 mục + modal, link tới css/ và js/
├─ INDEX.md            Bản đồ mã nguồn (TỰ SINH, không sửa tay)
├─ build.py            Công cụ ghép 1 file + tạo INDEX + kiểm cú pháp
├─ HUONG_DAN.md        File này
├─ css/                10 file, đánh số theo thứ tự nạp (thứ tự = cascade, KHÔNG đổi)
├─ js/                 12 file, đánh số theo thứ tự nạp
├─ dist/
│   └─ bang_tu_van.html   Bản 1 file để gửi / in / đưa lên web
└─ tools/
    ├─ split.py        Script tách (đã chạy 1 lần, giữ để tham khảo)
    └─ _original.html  Bản gốc 5.562 dòng (sao lưu, không sửa)
```

## 3. Cài đặt một lần

1. Cài **Python 3.8 trở lên** từ python.org. Trên Windows nhớ tick **"Add Python to PATH"**.
2. Kiểm tra: mở Terminal (hoặc CMD) và gõ `python --version`. Nếu báo lỗi, thử `py --version`.
3. (Tùy chọn) Cài **Node.js** để `build.py` tự kiểm cú pháp JS. Không có Node thì build vẫn chạy bình thường.
4. Giải nén thư mục `fujialpha` vào ổ đĩa, ví dụ `D:\fujialpha`, rồi mở bằng **VS Code** (`File > Open Folder`).

## 4. Lệnh hằng ngày

Mở Terminal trong thư mục `fujialpha` (VS Code: `Ctrl + ~`).

| Việc | Lệnh |
|---|---|
| Ghép 1 file + cập nhật INDEX + kiểm cú pháp | `python build.py` |
| Xem thử bản dev trên trình duyệt | `python build.py --serve` rồi mở `http://localhost:8000/index.html` |
| Kiểm tra hash so với bản gốc (chỉ đúng khi chưa sửa gì) | `python build.py --verify` |

Có thể mở thẳng `index.html` bằng cách nhấp đôi. Bản dev dùng `<script src>` thường nên chạy được cả khi mở kiểu `file://`.

## 5. Quy trình sửa một yêu cầu

1. Tra **bảng nhanh cuối `INDEX.md`** để biết yêu cầu thuộc file nào. Ví dụ "thêm kiểm tra EN 81-20" thuộc `js/04-rules-calc.js`.
2. Sửa **đúng file đó**, không đụng file khác.
3. Chạy `python build.py`. Nếu báo `X LỖI CÚ PHÁP` thì sửa lại file được nêu.
4. Mở `index.html` hoặc `dist/bang_tu_van.html` để thử.
5. Giao hàng bằng `dist/bang_tu_van.html`.

### Quy tắc an toàn
- **Không đổi tên hàm và biến toàn cục** nếu chưa kiểm tra, vì HTML đang gọi trực tiếp (`onclick="..."`).
- **Không đổi thứ tự** file trong `index.html` (khối `BUILD:CSS` và `BUILD:JS`). Thứ tự quyết định CSS cascade và việc khai báo `const/let`.
- **Đổi cấu trúc dữ liệu `state`** (thêm, bớt hoặc đổi tên trường của một phương án) thì nâng key lưu trữ trong `js/02-data-catalog.js`: `fujialpha_project_options_v5` thành `_v6`. Nếu không, dữ liệu nháp cũ trong trình duyệt có thể làm app lỗi.
- **Thêm file mới:** tạo file trong `css/` hoặc `js/`, thêm 1 dòng `<link>` hoặc `<script>` vào đúng khối trong `index.html`, thêm mô tả vào `DESC` trong `build.py`.
- `build.py` cảnh báo khi file vượt 500 dòng. Khi đó nên tách tiếp.
- **Không bao giờ mở `js/01-data-logo.js`** (logo base64, rất nặng token). Muốn đổi logo thì dùng lệnh Python ở mục 7.

## 6. Làm việc với Claude để tiết kiệm token

Mỗi phiên chỉ cần đưa:
1. **`INDEX.md`** (để Claude biết file nào chứa gì).
2. **Đúng 1-2 file** liên quan tới yêu cầu.

Mẫu câu lệnh:
> Đây là INDEX.md và js/04-rules-calc.js. Thêm kiểm tra EN 81-20 cho PIT/OH. Chỉ sửa file này, không đụng mục khác.

Claude trả về file đã sửa (hoặc đoạn `str_replace`). Bạn chép đè vào đúng file rồi chạy `python build.py`. Nên đưa `INDEX.md` vào **Project Files** để mỗi phiên đều có sẵn.

## 7. Một số thao tác Python thường dùng

**Đổi logo mới** (không cần mở file logo):
```python
# python tools/swap_logo.py logo_moi.png
import base64, sys, re
from pathlib import Path
png = base64.b64encode(Path(sys.argv[1]).read_bytes()).decode()
p = Path("js/01-data-logo.js")
t = p.read_text(encoding="utf-8")
t = re.sub(r'data:image/png;base64,[A-Za-z0-9+/=]+', 'data:image/png;base64,' + png, t, count=1)
p.write_text(t, encoding="utf-8")
print("Đã đổi logo")
```

**Tìm nhanh một hàm hoặc chuỗi** trong toàn bộ mã (không tốn token):
```python
# python tools/find.py evaluateQCVN
import sys
from pathlib import Path
key = sys.argv[1]
for f in sorted(list(Path("js").glob("*.js")) + list(Path("css").glob("*.css")) + [Path("index.html")]):
    if f.name == "01-data-logo.js":
        continue
    for i, line in enumerate(f.read_text(encoding="utf-8").split("\n"), 1):
        if key in line:
            print(f"{f}:{i}: {line.strip()[:120]}")
```

## 8. Lưu trữ và sao lưu

- Dùng **Git** để lưu lịch sử: `git init`, `git add .`, `git commit -m "mô tả"`. Mỗi lần sửa xong thì commit, cần quay lại bản cũ thì `git checkout`.
- Đẩy lên **GitHub** (repo riêng tư nếu có dữ liệu nội bộ như danh sách nhân sự).
- Phát hành lên **GitHub Pages**: copy `dist/bang_tu_van.html` thành `index.html` trong nhánh `gh-pages` (hoặc thư mục `docs/`), bật Pages trong Settings.
- Sao lưu định kỳ: nén cả thư mục `fujialpha` thành `.zip` theo ngày.
- Dữ liệu người dùng nhập (nháp, mẫu cấu hình) nằm trong **`localStorage` của trình duyệt**, không nằm trong file code. Việc ghép hay sửa code không làm mất dữ liệu này, trừ khi đổi key như ở mục 5.

## 9. Xử lý sự cố

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| `python` không nhận lệnh | Chưa thêm PATH | Dùng `py build.py` hoặc cài lại Python, tick "Add to PATH" |
| Trang trắng khi mở `index.html` | Lỗi cú pháp JS hoặc sai thứ tự script | F12 > Console xem lỗi; chạy `python build.py` để biết file lỗi |
| `X LỖI CÚ PHÁP js/...` | Thiếu dấu `}` hoặc `)` khi sửa | Sửa đúng file được báo |
| Giao diện mất định dạng sau khi sửa CSS | Đổi thứ tự file CSS | Trả về đúng thứ tự trong `index.html` |
| Dữ liệu cũ hiển thị sai sau khi đổi `state` | Chưa nâng key `localStorage` | Nâng `_v5` thành `_v6`, hoặc xóa dữ liệu trang trong trình duyệt |
| `build.py --verify` báo "KHÁC file gốc" | Đã có chỉnh sửa | Bình thường sau khi sửa. Chỉ dùng `--verify` ngay sau khi tách |
