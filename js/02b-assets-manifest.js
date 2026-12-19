/* Cấu hình danh sách ảnh — có thể dùng trực tiếp bằng 2 file .js, không cần chạy Python.
 * - Muốn chạy offline / ổn định tuyệt đối: điền sẵn đường dẫn tương đối vào các mảng bên dưới.
 * - Để mảng rỗng []: file 02c-assets-loader.js sẽ tự quét thư mục /assets trên GitHub
 *   và lấy trực tiếp tên file ảnh (bỏ đuôi) làm tên model hiển thị.
 */
window.ASSETS_MANIFEST = {
  "cabin": [],
  "floor": [],
  "ceiling": [],
  "handrail": [],
  "motor": []
};

window.ASSETS_AUTO_SCAN = {
  enabled: true,
  owner: "ducnvfuji",
  repo: "PHIEU_TU_VAN_TM_TU_NHAN",
  branch: "",          // Để trống để tự thử "main" rồi "master"
  assetsDir: "assets", // Thư mục gốc chứa ảnh (không thêm dấu / ở đầu/cuối)
  cacheMinutes: 5      // Lưu cache trình duyệt (phút) để tránh chạm giới hạn GitHub API
};
