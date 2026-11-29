// SHARED TEXTS (docs/PROMPT.md, PART 1), used as written. The sentences under NEW were written for this version and
// are listed in HANDOFF.md under "FOR THE OWNER TO REVIEW".
export const SHARED = {
  siteTitle: 'Phòng thí nghiệm sân vườn',
  pageTitle: (title: string) => `${title} – Phòng thí nghiệm sân vườn`,
  home: {
    title: 'PHÒNG THÍ NGHIỆM SÂN VƯỜN',
    subtitle: 'Em hãy chọn một thí nghiệm để bắt đầu nhé!',
    note: 'Kéo – thả dụng cụ, quan sát và rút ra kết luận. Không có điểm số, em cứ thoải mái thử nhé!',
    groups: { plants: 'Thực vật', animals: 'Động vật' },
    start: 'Bắt đầu ▶',
  },
  cards: [
    { n: 1, title: 'Các yếu tố cần thiết cho sự sống và phát triển của thực vật', subtitle: 'Cây đậu xanh · 5 yếu tố' },
    { n: 2, title: 'Trao đổi khí, nước và chất khoáng của thực vật với môi trường', subtitle: 'Cây xanh trong chậu' },
    { n: 3, title: '5 yếu tố cần thiết cho sự sống của động vật', subtitle: 'Gà con' },
    { n: 4, title: 'Trao đổi nước, không khí và thức ăn của động vật với môi trường', subtitle: 'Chuột bạch' },
    { n: 5, title: 'Cơ quan sinh sản của thực vật có hoa và quá trình tạo quả, hạt', subtitle: 'Hoa cà chua' },
    { n: 6, title: 'Sự hình thành cây con từ hạt, rễ, thân và lá của thực vật', subtitle: 'Đậu xanh · khoai lang · khoai tây · thuốc bỏng' },
    { n: 7, title: 'Sinh sản và vòng đời của động vật đẻ trứng', subtitle: 'Bướm' },
    { n: 8, title: 'Sinh sản và vòng đời của heo', subtitle: 'Động vật đẻ con' },
  ],
  groups: { plants: [1, 2, 5, 6], animals: [3, 4, 7, 8] },
  topBar: { home: 'Về trang chủ', help: 'Hướng dẫn', soundOn: 'Bật âm thanh', soundOff: 'Tắt âm thanh' },
  trayHeader: 'KHAY DỤNG CỤ',
  table: { lab: 'BÀN THÍ NGHIỆM', observe: 'BÀN QUAN SÁT' },
  reset: { button: 'LÀM LẠI THÍ NGHIỆM', confirm: 'Em có chắc muốn làm lại thí nghiệm không?', yes: 'LÀM LẠI', no: 'HỦY' },
  buttons: { close: 'ĐÓNG', cancel: 'HỦY', ok: 'ĐỒNG Ý', understood: 'ĐÃ HIỂU' },
  temperature: { down: 'Giảm nhiệt độ', up: 'Tăng nhiệt độ' },
  defaultHelp: ['Kéo dụng cụ từ khay bên trái và thả lên bàn thí nghiệm.', 'Làm theo các thông báo trên màn hình.'],
  /** NEW (not in the spec): shown while an experiment's 3D stage loads */
  loading: 'Đang chuẩn bị thí nghiệm…',
  errors: {
    open: 'Có lỗi khi mở thí nghiệm. Em hãy bấm LÀM LẠI THÍ NGHIỆM nhé.',
    no3dTitle: 'Máy chưa mở được màn hình 3D',
    no3dText: 'Em hãy nhờ thầy cô mở trang này bằng trình duyệt Google Chrome hoặc Microsoft Edge mới nhất nhé.',
    no3dButton: 'Về trang chủ',
    contextLost: 'Màn hình 3D vừa tạm dừng. Hãy bấm LÀM LẠI THÍ NGHIỆM để tiếp tục.',
    chunk: 'Không tải được thí nghiệm. Hãy kiểm tra kết nối mạng rồi tải lại trang.',
    /** NEW: an address the site does not have (the error page) */
    notFound: 'Không có trang này.',
    /** NEW: an experiment number the site does not have (the error page) */
    noExperiment: 'Không có thí nghiệm này.',
  },
  pwa: { offlineReady: 'Trang đã sẵn sàng dùng khi không có mạng.', update: 'Đã có phiên bản mới của trang.', updateNow: 'CẬP NHẬT', later: 'ĐỂ SAU' },
  pick: { picked: 'Đã chọn {0}. Hãy chọn nơi đặt.', cancel: 'Bỏ chọn' },
  /** NEW: announced (not shown) after a drop the logic answers without a message */
  placedAt: 'Đã đặt {0} vào {1}.',
  progress: { done: 'Đã xong', active: 'Đang làm', open: 'Có thể làm', locked: 'Chưa mở', compact: 'Bước {0}/{1}: {2}', label: 'Các bước thí nghiệm' },
  sheet: { open: 'Mở bảng thông tin', close: 'Thu gọn bảng thông tin' },
  sceneHeading: 'Mô tả cảnh',
  sequence: { pause: 'TẠM DỪNG', resume: 'TIẾP TỤC' },
  /** NEW: the lab screen's own words (HANDOFF.md, new Vietnamese texts) */
  panelLabel: 'Bảng thông tin',
  shortTitle: 'THÍ NGHIỆM {0}',
  toastClose: 'Đóng thông báo',
  tray: { scrollLeft: 'Cuộn khay sang trái', scrollRight: 'Cuộn khay sang phải', used: 'đã dùng' },
  zones: { bench: 'Bàn thí nghiệm', observe: 'Bàn quan sát' },
  scene: { onTable: 'Trên bàn có: {0}.', empty: 'Chưa có gì trên bàn.', fastForward: 'Đang tua nhanh: {0}.' },
} as const;

/** fill {0}, {1} … in a shared text */
export const fmt = (s: string, ...a: (string | number)[]) => s.replace(/\{(\d+)\}/g, (_, i) => String(a[+i] ?? ''));
