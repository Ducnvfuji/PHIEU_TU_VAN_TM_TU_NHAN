# INDEX - Bản đồ mã nguồn FUJIALPHA

> File này TỰ SINH bởi `python build.py`. Không sửa tay.
> Quy tắc: tìm hạng mục cần sửa trong bảng dưới -> chỉ mở ĐÚNG file đó.
> Không bao giờ mở `js/01-data-logo.js` (logo base64).

## JavaScript (nạp theo thứ tự này; const/let dùng chung toàn cục)

### `js/01-data-logo.js` (4 dòng) - Logo base64 (1 dòng rất dài - KHÔNG MỞ ĐỌC)
- (không liệt kê)

### `js/02-data-catalog.js` (120 dòng) - Danh sách nhân sự, tải trọng, tốc độ, cửa, motor, ray, model cabin/sàn/trần/tay vịn
- `STORAGE_DRAFT_KEY` :2 · `STORAGE_TEMPLATES_KEY` :3 · `SALES_LIST` :5 · `DESIGNER_LIST` :12 · `CHECKER_LIST` :17 · `ELEVATOR_ROLES` :22 · `LOAD_OPTIONS` :35 · `SPEED_OPTIONS` :36 · `DOOR_W_OPTIONS` :37 · `SHAFT_STRUCTURE_MAP` :39 · `DOOR_TYPES` :49 · `AREA_LOAD_TABLE` :65 · `RAIL_CATALOG` :90 · `CABIN_MODELS` :106 · `FLOOR_MODELS` :114 · `CEILING_MODELS` :115 · `HANDRAIL_MODELS` :116

### `js/02a-data-motors.js` (310 dòng) - Bảng dữ liệu 305 cấu hình động cơ (hãng, tải, tốc độ, mã, kW, biến tần, cáp tải)
- `MOTOR_CATALOG` :4

### `js/03-state.js` (146 dòng) - State mặc định, kho đa phương án
- `createDefaultOption()` :4 · `optionsList` :136 · `activeOptionIdx` :137 · `state` :138 · `currentViewMode` :139 · `pendingConfirmAction` :140 · `cadMode` :141 · `cadTheme` :142 · `previewZoomMode` :143 · `printIncludeCad` :144 · `lastPreviewList` :145

### `js/04-rules-calc.js` (470 dòng) - QCVN 02:2019, kiểm diện tích cabin, mã thang, tính toán cáp/số tầng  <- SỬA TIÊU CHUẨN Ở ĐÂY
- `getSalesRole()` :4 · `getCheckerRole()` :12 · `isSteelShaft()` :18 · `getEffectiveShaft()` :23 · `floor50()` :38 · `calcRecommendedCabin()` :42 · `analyzeCabinArea()` :64 · `evaluateQCVN()` :101 · `autoGenerateElevatorCode()` :218 · `syncFloorCountAndTravel()` :230 · `formatGroupedFloorHeights()` :259 · `recalcRopeLength()` :286 · `applyCabinFormula()` :300 · `getBrandMaxLoad()` :324 · `applyMotorRecord()` :329 · `updateMotorModelDatalist()` :339 · `onMotorModelSelected()` :375 · `applyAvgToAllFloors()` :435 · `spd` :453

### `js/05-thumbs-svg.js` (152 dòng) - Ảnh thumbnail SVG cho catalog
- `hashColor()` :4 · `sampleThumbSvg()` :10 · `renderMotorThumb()` :60 · `getCadPalette()` :78

### `js/06a-cad-shaft-types.js` (215 dòng) - Kiểu vẽ kết cấu hố: BTCT, BT tường gạch, thép chấn, nhôm định hình, thép hình (mặt bằng + mặt đứng)
- `t` :48 · `X0` :49 · `oW` :50 · `x0` :51 · `x1` :52 · `fillId` :53 · `ringFill` :55 · `outer` :56 · `inner` :57 · `svg` :59 · `b` :80 · `Ox` :81 · `plate` :82 · `corner` :88 · `b` :100 · `Ox` :101 · `prof` :106 · `tick` :110 · `sh` :146 · `holeW` :150 · `leftW` :151 · `tw` :157 · `tw` :167 · `tw` :177 · `tw` :189 · `ribs` :194 · `tw` :203

### `js/06-cad-svg.js` (612 dòng) - Vẽ bản vẽ CAD mặt bằng / mặt đứng bằng SVG
- `cwH` :101 · `cwY` :102 · `cwX` :103 · `cwMidX` :104 · `cwH` :112 · `cwY` :113 · `cwX` :114 · `cwMidX` :115 · `cwW` :123 · `cwX` :124 · `cwY` :125 · `cwMidY` :126 · `raw` :303 · `frac` :341 · `fy` :342 · `lbl` :344 · `isEdge` :345 · `beamY` :402 · `motorSpace` :403 · `sheaveCx` :404 · `sheaveCy` :405 · `sheaveCx` :426 · `sheaveCy` :427 · `b` :566 · `b` :570

### `js/07-validation.js` (265 dòng) - Thanh cảnh báo, popover, so sánh phương án
- `collectValidationWarnings()` :4 · `updateValidationStatusBar()` :106 · `toggleValidationPopover()` :134 · `closeValidationPopover()` :140 · `jumpToValidationField()` :145 · `toggleProfileMenu()` :174 · `closeProfileMenu()` :179 · `toggleCardAccordion()` :185 · `onCardHeaderClick()` :192 · `openCompareModal()` :200 · `renderCompareTable()` :205

### `js/08-ui-form.js` (455 dòng) - Dropdown, gắn sự kiện input, render động, gallery
- `zoomTimer` :4 · `attachHoldZoom()` :5 · `populateDropdowns()` :37 · `syncStateToInputs()` :61 · `bindInputs()` :75 · `handleFieldSideEffects()` :98 · `quickPickLoad()` :179 · `quickPickSpeed()` :188 · `renderFloorHeightsRow()` :197 · `updateFloorSummaryPreview()` :233 · `renderVisualGallery()` :238 · `renderNotesEditor()` :257 · `addNoteItem()` :279 · `removeNoteItem()` :295 · `updateAllDynamicUI()` :302

### `js/09-options-templates.js` (513 dòng) - Quản lý phương án 01/02/..., mẫu cấu hình, localStorage
- `renderOptionTabs()` :4 · `switchOption()` :28 · `duplicateOption()` :40 · `deleteOption()` :57 · `getDefaultTemplates()` :82 · `loadTemplatesList()` :106 · `openSaveTemplateModal()` :119 · `confirmSaveTemplate()` :128 · `openLoadTemplateModal()` :142 · `applyTemplate()` :165 · `removeTemplate()` :183 · `saveAllOptions()` :190 · `loadDraftOptions()` :196 · `confirmResetNew()` :211 · `PROJECT_FILE_SCHEMA` :236 · `PROJECT_FILE_VERSION` :237 · `lastProjectFileHandle` :238 · `lastProjectFileName` :239 · `buildSafeProjectFileName()` :241 · `buildProjectPayload()` :262 · `triggerJsonDownload()` :273 · `packProjectToJsonFile()` :286 · `parseAndValidateProjectJson()` :341 · `applyImportedProject()` :369 · `importProjectFileObject()` :391 · `openProjectWithFileInput()` :407 · `openProjectFromJsonFile()` :425 · `setupProjectFileShortcutsAndDrop()` :449

### `js/10-print.js` (357 dòng) - Dựng trang xem trước và in A4
- `formatVnDate()` :4 · `getDoorDesc()` :11 · `renderPrintHeaderHtml()` :16 · `buildOptionPrintHtml()` :32 · `renderPreview()` :279 · `applyPreviewZoom()` :287 · `setPreviewZoom()` :305 · `togglePrintIncludeCad()` :313 · `setViewMode()` :320 · `printCurrentOption()` :338 · `printAllOptions()` :348

### `js/11-utils-boot.js` (254 dòng) - Modal, Google Maps, toast, khởi động app
- `openGoogleMaps()` :4 · `openCabinModal()` :10 · `renderCabinModalGrid()` :15 · `openModal()` :42 · `closeModal()` :46 · `openConfirmModal()` :51 · `toastTimer` :60 · `showToast()` :61 · `escapeHtml()` :70 · `bootstrapApp()` :82 · `inp` :168

## CSS (nạp theo thứ tự này; thứ tự quyết định cascade, KHÔNG đổi thứ tự)

### `css/01-base.css` (150 dòng) - Biến màu :root, topbar, nút bấm
- FIXED TOP TOOLBAR :40 · BUTTONS :112

### `css/02-layout.css` (337 dòng) - Khung app, banner công ty, thanh phương án, nav mục, card + lưới 12 cột
- MAIN WORKSPACE (WIDE 1640px) :1 · Company Header Banner inside Editor :8 · Multi-Option Switcher Bar :55 · Fixed Quick Section Anchor Nav (directly below topbar) :114 · Single-column Notes Editor :171 · CARDS & 12-COL GRID :252 · Banded Rows inside Section 2 (Straight Rows & Columns) :306

### `css/03-form.css` (439 dòng) - Ô nhập, radio/checkbox, chip, hộp ghi chú, OH/PIT, motor, gallery model, zoom giữ
- FORM FIELDS :1 · Radio & Checkbox Pills (Red Theme) :116 · Quick Pick Chips :151 · Inline Notice / Hint Boxes :176 · OH + Beam/Room + PIT Stacked Card :215 · Floor Elevation Horizontal Strip (Right below PIT) :227 · Motor Card :292 · VISUAL MODEL SELECTORS (CABIN, FLOOR, CEILING, HANDRAIL) :315 · Synchronized 50% compact size & 4:3 aspect ratio for BOTH Fl :347 · Handrail: 8 compact thumbnails in 1 single row on desktop :352 · Press-and-Hold Zoom Overlay :403

### `css/04-modal.css` (81 dòng) - Modal, toast
- MODALS :1 · Toast :61

### `css/05-preview-print.css` (208 dòng) - Giao diện xem trước + in A4
- PREVIEW & PRINT A4 STYLES :1 · Borderless Project Meta & Config on Print :94 · Clean Print Tables (No white-on-dark, subtle crisp lines for :118 · Personnel table left-aligned all 4 columns :163 · Notes Section: Horizontal Rules Only (NO closed box) :170

### `css/06-cad-live.css` (48 dòng) - Khung CAD 2D live
- CAD 2D LIVE PLAN (EDITOR ONLY) :1

### `css/07-responsive-print.css` (40 dòng) - Responsive + @media print
- RESPONSIVE :1 · PRINT MEDIA :10

### `css/08-cad-tabs.css` (99 dòng) - Tab CAD, theme sáng/tối, modal zoom CAD
- CAD 2D LIVE: TABS, THEME & ZOOM MODAL :1

### `css/09-validation.css` (178 dòng) - Thanh cảnh báo, ký hiệu ▲ khi in, modal so sánh
- VALIDATION SUMMARY BAR & PRINT WARNINGS :1 · Print A4 Warning Triangle & Page 2 Legend :126 · COMPARE OPTIONS MODAL :146

### `css/10-laptop-zoom.css` (352 dòng) - Tối ưu laptop <=1366px, zoom preview, trang 3/3 CAD
- LAPTOP <= 1366px SPACE OPTIMIZATION ONLY :1 · PREVIEW ZOOM & PAGE 3/3 CAD 2D :93 · GHIM CHUNG 3 THANH ĐẦU TRANG, BẢO VỆ LOGO & CĂN PHẢI NHÓM NÚ :164 · Hàng 1: không khóa height cứng để tránh tràn đè xuống hàng 2 :193 · Hàng 2: Thanh Danh sách phương án (trái) + Nút thao tác (căn :239 · Chừa đúng chiều cao thực tế của khung ghim (JS tự cập nhật - :274 · Khi in A4: ẩn toàn bộ khung ghim, bỏ padding đầu trang :285 · Tối ưu khoảng cách Hàng 1 trên laptop <= 1366px (đủ độ ưu ti :295 · NÚT ĐÓNG GÓI / MỞ HỒ SƠ TRÊN HÀNG 1 & OVERLAY KÉO-THẢ .JSON :310

## Bảng nhanh: yêu cầu -> file cần mở

| Yêu cầu | Mở file |
|---|---|
| Thêm/sửa quy chuẩn, kiểm OH/PIT/phòng máy | `js/04-rules-calc.js` |
| Thêm tải trọng, tốc độ, motor, ray, model | `js/02-data-catalog.js` |
| Thêm/xóa nhân sự | `js/02-data-catalog.js` |
| Đổi cấu trúc dữ liệu 1 phương án | `js/03-state.js` (nhớ nâng key `_v5` -> `_v6`) |
| Sửa bản vẽ CAD (bố cục, kích thước) | `js/06-cad-svg.js` + `css/06-cad-live.css`, `css/08-cad-tabs.css` |
| Sửa hình kết cấu hố (BTCT, gạch, thép chấn, nhôm, thép hình) | `js/06a-cad-shaft-types.js` (màu: `js/05-thumbs-svg.js`) |
| Sửa cảnh báo / so sánh | `js/07-validation.js` + `css/09-validation.css` |
| Sửa form nhập, dropdown | `js/08-ui-form.js` + `css/03-form.css` |
| Sửa mẫu cấu hình, lưu nháp | `js/09-options-templates.js` |
| Sửa bản in A4 | `js/10-print.js` + `css/05-preview-print.css`, `css/07-responsive-print.css` |
| Đổi màu, font, nút | `css/01-base.css` |
| Đổi bố cục khung, lưới | `css/02-layout.css` |
| Thêm/bớt ô trong 6 mục form | `index.html` (đúng section cần sửa) |
