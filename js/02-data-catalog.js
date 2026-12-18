
    const STORAGE_DRAFT_KEY = "fujialpha_project_options_v6";
    const STORAGE_TEMPLATES_KEY = "fujialpha_saved_templates_v6";

    const SALES_LIST = [
      "Lê Hải Lưu", "Đỗ Việt Anh", "Lê Đức Anh", "Vũ Thanh Quang", "Hoàng Văn Tuấn",
      "Vũ Hoài Nam", "Nguyễn Thị Thanh Tâm", "Vũ Thành Nam", "Trần Trọng Đạt",
      "Mai Quý Dương", "Lê Thành Trung", "Đặng Tần Thúc Bảo", "Sầm Đức Thắng",
      "Bùi Quang Đạt", "Trần Văn Cường", "Nguyễn Sơn Dương"
    ];

    const DESIGNER_LIST = [
      "Nguyễn Xuân Trường", "Ngô Đăng Quang", "Đào Lê Quốc Tiến",
      "Nguyễn Xuân Quyết", "Trương Văn Dưỡng"
    ];

    const CHECKER_LIST = [
      "Cao Thế Anh",
      "Nguyễn Việt Đức"
    ];

    const ELEVATOR_ROLES = [
      "Thang máy tải khách",
      "Thang Homelift",
      "Thang máy tải hàng kèm người",
      "Thang máy tải hàng không kèm người (tải trọng <=300kg)",
      "Thang máy băng ca - Bệnh viện",
      "Thang tải thực phẩm",
      "Thang PCCC",
      "Thang chở Ôtô",
      "Thang máy tròn",
      "Thang quan sát"
    ];

    const LOAD_OPTIONS = [300, 350, 450, 550, 630, 700, 750, 800, 900, 1000, 1150, 1350, 1600, 2000, 2500, 3000, 5000, 10000];
    const SPEED_OPTIONS = ["0.3", "0.5", "1.0", "1.5", "1.75", "2.00", "2.5", "3.0", "4.0"];
    const DOOR_W_OPTIONS = [600, 650, 700, 750, 800, 850, 900, 1000, 1100, 1200, 1400, 1500, 1600];

    const SHAFT_STRUCTURE_MAP = [
      { label: "Hố bê tông tường gạch [tiêu chuẩn]", beam: "Trên dầm Bê tông cốt thép", isSteel: false, cad: "brick" },
      { label: "Hố bê tông tường gạch [phi tiêu chuẩn]", beam: "Động cơ đặt trên Rail", isSteel: false, cad: "brick" },
      { label: "Hố bê tông cốt thép toàn bộ giếng thang", beam: "Trên dầm Bê tông cốt thép", isSteel: false, cad: "rc" },
      { label: "Khung thép chấn [tiêu chuẩn]", beam: "Trên dầm khung thép", isSteel: true, cad: "bent" },
      { label: "Khung thép chấn [phi tiêu chuẩn]", beam: "Động cơ đặt trên Rail", isSteel: true, cad: "bent" },
      { label: "Khung thép hình", beam: "Trên dầm khung thép", isSteel: true, cad: "section" },
      { label: "Khung Nhôm định hình", beam: "Trên dầm khung thép", isSteel: true, cad: "alu" }
    ];

    const DOOR_TYPES = [
      { code: "CO", desc: "Cửa 2 Cánh đóng mở từ tâm" },
      { code: "2CO", desc: "Cửa 4 Cánh đóng mở từ tâm" },
      { code: "3CO", desc: "Cửa 6 Cánh đóng mở từ tâm" },
      { code: "SO", desc: "Cửa 2 Cánh đóng mở lệch về 1 phía" },
      { code: "MO", desc: "Cửa mở bằng tay" },
      { code: "ATO", desc: "Cửa bản lề mở 1 cánh tự động" },
      { code: "ATO-2P", desc: "Cửa bản lề mở 2 cánh tự động" },
      { code: "2U", desc: "Cửa 2 cánh mở lên" },
      { code: "UD", desc: "Cửa 1 cánh mở lên, 1 cánh mở xuống" },
      { code: "RD", desc: "Cửa cuốn" },
      { code: "FD-CA", desc: "Cửa xếp cho cabin" },
      { code: "N/A", desc: "Không sử dụng cửa cabin" }
    ];

    // Exact area table (NO ROUNDING!)
    const AREA_LOAD_TABLE = [
      { area: 0.9, load: 300 },
      { area: 1.033, load: 350 },
      { area: 1.3, load: 450 },
      { area: 1.5, load: 550 },
      { area: 1.66, load: 630 },
      { area: 1.8, load: 700 },
      { area: 1.9, load: 750 },
      { area: 2.0, load: 800 },
      { area: 2.2, load: 900 },
      { area: 2.4, load: 1000 },
      { area: 2.7, load: 1150 },
      { area: 3.1, load: 1350 },
      { area: 3.56, load: 1600 },
      { area: 4.2, load: 2000 },
      { area: 5.0, load: 2500 },
      { area: 5.8, load: 3000 },
      { area: 9.0, load: 5000 },
      { area: 17.0, load: 10000 }
    ];

// Bảng chuẩn Rail dẫn hướng theo Tải trọng & Tốc độ
    // - low  : tốc độ <= 1.0 m/s
    // - high : tốc độ > 1.0 và <= 2.5 m/s
    // - > 2.5 m/s: dữ liệu update sau, yêu cầu nhập tay
    const RAIL_CATALOG = {
      low: [
        { maxLoad: 800,   cabin: "T78",  cwt: "T78" },
        { maxLoad: 1150,  cabin: "T89",  cwt: "T78" },
        { maxLoad: 10000, cabin: "T114", cwt: "T89" }
      ],
      high: [
        { maxLoad: 350,   cabin: "T78",  cwt: "TK5A" },
        { maxLoad: 630,   cabin: "T78",  cwt: "T78" },
        { maxLoad: 1000,  cabin: "T89",  cwt: "T78" },
        { maxLoad: 1150,  cabin: "T114", cwt: "T78" },
        { maxLoad: 10000, cabin: "T114", cwt: "T89" }
      ]
    };

    // 48 Cabin models, 6 Floor models, 8 Ceiling models, 8 Handrail models
    const CABIN_MODELS = Array.from({ length: 48 }, (_, i) => {
      const idx = String(i + 1).padStart(2, "0");
      if (i === 0) return "FJA-C03-TC";
      if (i === 1) return "FJA-ECO03";
      if (i === 2) return "FJA-C20-LC";
      const series = i < 16 ? "TC" : (i < 32 ? "ECO" : "LC");
      return `FJA-C${idx}-${series}`;
    });
    const FLOOR_MODELS = ["FJA-SAN-01", "FJA-SAN-02", "FJA-SAN-03", "FJA-SAN-04", "FJA-SAN-05", "FJA-SAN-06"];
    const CEILING_MODELS = ["FJA-TR-01", "FJA-TR-02", "FJA-TR-03", "FJA-TR-04", "FJA-TR-05", "FJA-TR-06", "FJA-TR-07", "FJA-TR-08"];
    const HANDRAIL_MODELS = [
      "FJA-TV01-TC", "FJA-TV02-TC", "FJA-TV03-LC", "FJA-TV04-LC",
      "FJA-TV05-GD", "FJA-TV06-GD", "FJA-TV07-LC", "FJA-TV08-IN"
    ];

