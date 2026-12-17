# python tools/swap_logo.py logo_moi.png
# Thay logo base64 trong js/01-data-logo.js mà không cần mở file.
import base64
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
png = base64.b64encode(Path(sys.argv[1]).read_bytes()).decode()
p = ROOT / "js" / "01-data-logo.js"
t = p.read_text(encoding="utf-8")
t2 = re.sub(r"data:image/png;base64,[A-Za-z0-9+/=]+", lambda m: "data:image/png;base64," + png, t, count=1)
assert t2 != t, "Không tìm thấy logo cũ để thay"
p.write_text(t2, encoding="utf-8")
print("Đã đổi logo. Chạy: python build.py")
