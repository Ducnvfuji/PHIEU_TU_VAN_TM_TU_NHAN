    /* ==========================================================================
       2. DEFAULT STATE & MULTI-OPTION STORE
       ========================================================================== */
    function createDefaultOption(optNum = "01") {
      return {
        projectType: "",
        investorName: "",
        projectAddress: "",
        consultDate: new Date().toISOString().slice(0, 10),
        optionNumber: optNum,
        salesPerson: "Lê Hải Lưu",
        designerName: "Ngô Đăng Quang",
        checkerName: "Cao Thế Anh",
        approverName: "Vũ Tiến Thành",
        consultBasis: "Theo kích thước kinh doanh cung cấp hoặc khảo sát",

        elevatorCode: "AP-P6-CO-60-5/5/5",
        standardType: "Tiêu chuẩn",
        elevatorRole: "Thang máy tải khách",
        machineRoom: "Thang không phòng máy",
        locationType: "Trong nhà",
        quantity: 1,
        loadKg: 450,
        speed: "1.0",
        cwtPosition: "Phía sau Cabin",
        shaftStructure: "Hố bê tông tường gạch [tiêu chuẩn]",
        machineBeamType: "Dầm máy vắt chéo",
        liftingHook: "Chủ đầu tư cung cấp và thực hiện",
        tractionRatio: "2:1",
        floors: 5,
        stops: 5,
        doors: 5,
        floorLabels: "1,2,3,4,5",
        avgFloorHeight: 3400,
        travelHeight: 13600,
        floorHeights: [3400, 3400, 3400, 3400],

        shaftW: 1600,
        shaftD: 1600,
        steelOuterW: 1580,
        steelOuterD: 1580,
        steelInnerW: 1500,
        steelInnerD: 1500,
        autoCalcCabin: true,
        cabinW: 1150,
        cabinD: 1050,
        cabinH: 2350,
        doorW: 700,
        doorH: 2100,

        ohHeight: 4800,
        beamHeight: 3900,
        beamLayout: "Vắt ngang",
        roomHeight: 2200,
        pitDepth: 1400,

        motorBrand: "NIDEC",
        motorBrandCustom: "",
        motorModel: "WJC-450-100",
        motorPower: 3.0,
        controllerType: "Đồng bộ với Động cơ",
        inverterPower: 5.5,
        ropeStrands: 4,
        ropeDiameter: 8,
        ropeLength: 200,
        compChainUse: "Không sử dụng",
        compChainType: "FWBS",
        compChainDia: "",
        compChainStrands: "",
        compChainLength: "",
        travelCableQty: 1,
        travelCableKgPerM: 0,
        ropeExtraLen: 12,
        ropeEndTieLen: 14.4,
        chainExtraLen: 3,
        compRatioMin: 0.8,
        compRatioMax: 1.05,
        railCabinType: "T78",
        railCabinQty: 2,
        railCwtType: "T78",
        railCwtQty: 2,

        cabinModelMode: "Chọn theo mẫu",
        cabinModel: "FJA-C03-TC",
        wallFrontMode: "Đồng bộ theo model cabin",
        wallFrontMat: "Inox",
        wallSideMode: "Đồng bộ theo model cabin",
        wallSideMat: "Inox",
        wallBackMode: "Đồng bộ theo model cabin",
        wallBackMat: "Inox",
        cabinFloorMode: "Fuji cung cấp theo model chỉ định",
        cabinFloorModel: "FJA-SAN-01",
        cabinCeilingMode: "Fuji cung cấp theo model chỉ định",
        cabinCeilingModel: "FJA-TR-01",
        handrailMode: "Tùy chọn mẫu",
        handrailModel: "FJA-TV07-LC",
        handrailQty: 2,

        doorCabinMat: "Inox",
        doorCabinType: "CO",
        doorMainMat: "Inox",
        doorMainType: "CO",
        doorOtherMat: "Inox",
        doorOtherType: "CO",
        jambMain: "Bản hẹp",
        horzDispMain: "Không",
        jambOther: "Bản hẹp",
        horzDispOther: "Không",
        fireStandard: "Cửa thường",

        cwtType: "Tiêu chuẩn",
        cwtMatConcrete: true,
        cwtMatSteel: false,
        cwtWeightNote: "Nhà máy xác định theo tải trọng thang",
        bufferCabin: "Cao su",
        bufferCabinQty: 1,
        bufferCwt: "Cao su",
        bufferCwtQty: 1,

        safetyGearPos: "Phía dưới Cabin",
        pulleyPos: "Phía trên Cabin",
        escapeHatch: "Không sử dụng",
        roofBalustrade: "Không sử dụng",
        doorAlignment: "Cửa cân tim so với cabin",

        steelSupplier: "Nhà thầu thang máy",
        steelPaintColor: "Mã chưa xác định",
        cabinFrameColor: "Mã chưa xác định",
        shaftGlassColor: "Mã chưa xác định",
        cabinCladdingUse: "Có sử dụng",
        cabinCladdingMat: "Thép sơn tĩnh điện",
        cwtCladdingUse: "Có sử dụng",
        cwtCladdingMat: "Thép sơn tĩnh điện",

        notes: [
          "Đảm bảo kích thước thông thủy hố thang thả rọi từ trên xuống dưới sau khi đã sơn trát hoàn thiện là: {{SHAFT_DIM}}.",
          "Nếu không đảm bảo thì thông số thang sẽ thay đổi hoặc chủ đầu tư phải đục tỉa để đảm bảo kích thước đã thống nhất.",
          "Các kích thước Hố thang, Pit, OH, cấu tạo hố thang được thực hiện theo thông tin kinh doanh cung cấp cho kỹ thuật thực hiện.",
          "Tủ điều khiển được lắp đặt tại vị trí đảm bảo nhiệt độ không lớn hơn 40 độ C và có thể thay đổi vị trí tủ theo kiến trúc tòa nhà.",
          "Kích thước cao tầng thực tế theo bảng kê (nếu có) hoặc tính theo dự toán cao độ 3400mm / 1 tầng.",
          "Chủ đầu tư bố trí 1 phòng tại tầng tum đặt tủ điều khiển và cách động cơ không quá 5m."
        ]
      };
    }

    let optionsList = [createDefaultOption("01")];
    let activeOptionIdx = 0;
    let state = optionsList[0];
    let currentViewMode = "edit";
    let pendingConfirmAction = null;
    let cadMode = "plan";        // 'plan' | 'elevation'
    let cadTheme = "light";      // 'dark' | 'light' (mặc định sáng)
    let previewZoomMode = "100"; // '75' | '100' | 'fit'
    let printIncludeCad = false; // default off
    let lastPreviewList = null;

