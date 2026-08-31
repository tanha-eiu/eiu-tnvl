(function(){
/* ============================================================================
   labs/Bai5-MachCauRLCGop.js
   Bài 5 — Mạch cầu đo R, L, C (PHYS100 — Vật lý Đại cương)

   Bài này là Bài 8A + Bài 8B của PHYS102 GHÉP LẠI thành 1 báo cáo có 3 tab
   (nâng từng PHẦN của 8A/8B thành 1 tab ngang hàng, KHÔNG lồng 2 tab sẵn có
   của Bài 8A vào bên trong 1 tab — xem lý do ở Bai8A-MachCauRLC.js):
     Tab 1 "Điện trở"   = phần điện trở của Bài 8A (window.Lab8AShared.rPart)
     Tab 2 "Cuộn dây"   = phần cuộn dây của Bài 8A (window.Lab8AShared.lPart)
     Tab 3 "Tụ điện"    = toàn bộ nội dung Bài 8B (window.Lab8BShared.cPart)

   KHÔNG viết lại nội dung — dùng lại nguyên hàm dựng "II. Bảng số liệu" +
   "III. Tính toán" + "VI. Kết quả" của từng phần qua window.Lab8AShared /
   window.Lab8BShared (xem đầu file Bai8A-MachCauRLC.js và
   Bai8B-MachCauRLC.js). Mỗi tab tự thêm tiền tố id riêng để không trùng dữ
   liệu giữa 3 tab trong cùng 1 báo cáo:
     Tab 1 (điện trở) → P='r-'   Tab 2 (cuộn dây) → P='l-'   Tab 3 (tụ điện) → P='c-'
   (Trùng đúng tiền tố 'r-'/'l-' mà Bài 8A tự dùng cho bản PHYS102 độc lập
   của chính nó — không sao, vì đây là 2 báo cáo/labNo hoàn toàn khác nhau,
   dữ liệu lưu riêng theo course+lab+group, không đụng nhau.)

   PHỤ THUỘC NẠP TRƯỚC: file này BẮT BUỘC phải chạy SAU khi
   Bai8A-MachCauRLC.js và Bai8B-MachCauRLC.js đã chạy xong (để
   window.Lab8AShared/window.Lab8BShared tồn tại) — xếp đúng thứ tự trong
   labs/manifest.js (sau 2 file 8A/8B). Trang chính đã đặt async=false khi
   nạp từng file trong manifest.js (từ đợt sửa Bài 4 gộp) nên các file LUÔN
   chạy đúng thứ tự khai báo, dù tải song song.

   "I. Nhiệm vụ và phương pháp đo" viết riêng 1 đoạn chung cho cả bài (gộp ý
   cả 3 phần: điện trở, cuộn dây, tụ điện), không dùng lại đoạn "I." của
   8A/8B (mỗi bên chỉ nói 1 phần nhiệm vụ).

   Việc chuyển tab .mat-tab/.mat-panel do engine xử lý CHUNG cho mọi bài (xem
   Bai4-VaChamDemKhong.js — PHYS101 Bài 4 — và Bai4-CauDayWheatstoneGop.js —
   PHYS100 Bài 4 — đã dùng đúng pattern này trước).

   ĐIỂM RÁP NỐI: file này chỉ dùng LabUtils.*, window.Lab8AShared,
   window.Lab8BShared, registerLabModule() — không sửa/gọi thẳng hàm nội bộ
   khác của engine.
   ============================================================================ */

function buildLab5Doc(mode){
  LabUtils.setMode(mode);
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý Đại cương — Bài 5</p>';
  h+='<h1 class="dhead">Mạch cầu đo R, L, C</h1>';
  h+='<p class="dsub">R, L, C measuring bridge</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Nhiệm vụ đo: xác định điện trở, điện cảm cuộn dây và điện dung tụ điện, cả 3 bằng mạch cầu dây trượt (âm thoa/tai nghe cân bằng ở vị trí x). Chọn đúng tab bên dưới cho từng phần. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II–VI. Đo và tính toán</h2>';
  h+='<div class="mat-tabs">';
  h+='<button class="mat-tab active" data-mat="r">1. Điện trở</button>';
  h+='<button class="mat-tab" data-mat="l">2. Cuộn dây</button>';
  h+='<button class="mat-tab" data-mat="c">3. Tụ điện</button>';
  h+='</div>';

  h+='<div class="mat-panel active" data-matp="r">'+window.Lab8AShared.rPart(mode,'r-')+'</div>';
  h+='<div class="mat-panel" data-matp="l">'+window.Lab8AShared.lPart(mode,'l-')+'</div>';
  h+='<div class="mat-panel" data-matp="c">'+window.Lab8BShared.cPart(mode,'c-')+'</div>';

  h+='</div></div>';
  return h;
}

/* compute() gộp kết quả tính của cả 3 tab — mỗi bên tự đọc/ghi đúng id có
   tiền tố P của mình (r- / l- / c-), không đụng tới nhau. */
function computeLab5(F){
  return Object.assign({},
    window.Lab8AShared.computeR(F,'r-'),
    window.Lab8AShared.computeL(F,'l-'),
    window.Lab8BShared.computeC(F,'c-')
  );
}

registerLabModule('PHYS100', 5, {
  title:'Mạch cầu đo R, L, C (Bài 5)',
  buildDoc: buildLab5Doc,
  compute: computeLab5
});
})();
