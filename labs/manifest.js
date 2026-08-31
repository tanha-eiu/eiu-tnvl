/* labs/manifest.js
   Danh sách file bài thí nghiệm cần nạp — thêm bài mới thì thêm 1 dòng vào đây,
   KHÔNG cần sửa file HTML chính. Thứ tự trong danh sách KHÔNG quan trọng, TRỪ
   KHI 1 bài dùng lại code của bài khác qua window.<Ten>Shared (vd
   Bai4-CauDayWheatstoneGop.js cần Bai6A/Bai6B đã chạy trước) — bài phụ thuộc
   phải đứng SAU bài nó dùng lại trong danh sách này. */
window.LAB_FILES = [
  'Bai1-HangSoCoBan.js',
  'Bai2-GiaTocTrongTruong.js',
  'Bai3-MomentQuanTinh.js',
  'Bai4-VaChamDemKhong.js',
  'Bai5-DoNhotBiRoi.js',
  'Bai6A-CauDayWheatstone.js',
  'Bai6B-DienTroSuatDayDan.js',
  'Bai7-DienDungQuaCau.js',
  'Bai8A-MachCauRLC.js',
  'Bai8B-MachCauRLC.js',
  'Bai9-StefanBoltzmann.js',
  'Bai10A-ThauKinh.js',
  'Bai10B-ThauKinh.js',
  'Bai11-DienTichRiengEM.js',
  'Bai12-GiaoThoaAnhSang.js',
  /* Bai4-CauDayWheatstoneGop.js (PHYS100 — Bài 4, ghép 6A+6B thành 2 tab)
     PHẢI nạp SAU 2 dòng Bai6A/Bai6B ở trên — nó dùng lại code qua
     window.Lab6AShared/window.Lab6BShared do 2 file đó gán ra. Trang chính
     đặt async=false khi nạp từng file nên thứ tự ở đây được giữ đúng. */
  'Bai4-CauDayWheatstoneGop.js',
  /* Bai5-MachCauRLCGop.js (PHYS100 — Bài 5, ghép 8A+8B thành 3 tab) PHẢI nạp
     SAU 2 dòng Bai8A/Bai8B ở trên — nó dùng lại code qua
     window.Lab8AShared/window.Lab8BShared do 2 file đó gán ra. */
  'Bai5-MachCauRLCGop.js'
];
