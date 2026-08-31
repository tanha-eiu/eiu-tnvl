(function(){
/* ============================================================================
   labs/Bai4-CauDayWheatstoneGop.js
   Bài 4 — Cầu dây Wheatstone (PHYS100 — Vật lý Đại cương)

   Bài này là Bài 6A + Bài 6B của PHYS102 GHÉP LẠI thành 1 báo cáo có 2 tab:
     Tab 1 "Tính điện trở"       = nguyên nội dung Bài 6A (đo điện trở tương
                                    đương các tổ hợp điện trở bằng cầu dây)
     Tab 2 "Tính điện trở suất"  = nguyên nội dung Bài 6B (đo điện trở suất
                                    dây dẫn kim loại Cu-Ni, Cu-Zn bằng cầu dây)

   KHÔNG viết lại nội dung — dùng lại TOÀN BỘ "II. Bảng số liệu" + "III. Tính
   toán" + "VI. Kết quả" của Bài 6A/6B qua window.Lab6AShared.sections() /
   window.Lab6BShared.sections() (xem đầu file Bai6A-CauDayWheatstone.js và
   Bai6B-DienTroSuatDayDan.js). Mỗi tab tự thêm tiền tố id riêng để không
   trùng dữ liệu giữa 2 tab trong cùng 1 báo cáo:
     Tab 1 (6A) → P='a-'      Tab 2 (6B) → P='b-'
   (Bản PHYS102 độc lập 6A/6B vẫn dùng P='' — không đổi id cũ, không ảnh
   hưởng dữ liệu báo cáo đã nộp trước đây.)

   PHỤ THUỘC NẠP TRƯỚC: file này BẮT BUỘC phải chạy SAU khi
   Bai6A-CauDayWheatstone.js và Bai6B-DienTroSuatDayDan.js đã chạy xong (để
   window.Lab6AShared/window.Lab6BShared tồn tại) — xếp đúng thứ tự trong
   labs/manifest.js (sau 2 file 6A/6B). Trang chính đã đặt async=false khi
   nạp từng file trong manifest.js nên các file LUÔN chạy đúng thứ tự khai
   báo, dù tải song song.

   "I. Nhiệm vụ và phương pháp đo" viết riêng 1 đoạn chung cho cả bài (gộp ý
   cả 2 mục đích: đo điện trở tương đương + đo điện trở suất dây dẫn), không
   dùng lại đoạn "I." của 6A/6B (mỗi bên chỉ nói 1 nửa nhiệm vụ).

   Việc chuyển tab .mat-tab/.mat-panel do engine xử lý CHUNG cho mọi bài (xem
   Bai4-VaChamDemKhong.js — PHYS101 Bài 4 — đã dùng đúng pattern này trước).

   ĐIỂM RÁP NỐI: file này chỉ dùng LabUtils.*, window.Lab6AShared,
   window.Lab6BShared, registerLabModule() — không sửa/gọi thẳng hàm nội bộ
   khác của engine.
   ============================================================================ */

function buildLab4Doc(mode){
  LabUtils.setMode(mode);
  var h='<div class="sheet">';
  h+='<p class="dtitle">Báo cáo thí nghiệm Vật lý Đại cương — Bài 4</p>';
  h+='<h1 class="dhead">Cầu dây Wheatstone</h1>';
  h+='<p class="dsub">Wheatstone Bridge</p>';

  h+=LabUtils.infoTable();

  h+='<div class="sec"><h2 class="sec-title">I. Nhiệm vụ và phương pháp đo</h2>';
  h+='<div class="rich task" data-f="sec1" contenteditable="true"></div>';
  h+='<p class="hint">Nhiệm vụ đo: (1) xác định điện trở tương đương khi ghép song song, nối tiếp và hỗn hợp các điện trở mẫu; (2) xác định điện trở suất của dây dẫn kim loại (Cu-Ni, Cu-Zn) — cả 2 bằng cầu dây Wheatstone. Chọn đúng tab bên dưới cho từng phần. Chèn công thức bằng nút ở góc dưới phải màn hình.</p></div>';

  h+='<div class="sec"><h2 class="sec-title">II–VI. Đo và tính toán</h2>';
  h+='<div class="mat-tabs">';
  h+='<button class="mat-tab active" data-mat="a">1. Tính điện trở</button>';
  h+='<button class="mat-tab" data-mat="b">2. Tính điện trở suất</button>';
  h+='</div>';

  h+='<div class="mat-panel active" data-matp="a">'+window.Lab6AShared.sections(mode,'a-')+'</div>';
  h+='<div class="mat-panel" data-matp="b">'+window.Lab6BShared.sections(mode,'b-')+'</div>';

  h+='</div></div>';
  return h;
}

/* compute() gộp kết quả tính của cả 2 tab — mỗi bên tự đọc/ghi đúng id có
   tiền tố P của mình (a- / b-), không đụng tới nhau. */
function computeLab4(F){
  return Object.assign({}, window.Lab6AShared.compute(F,'a-'), window.Lab6BShared.compute(F,'b-'));
}

registerLabModule('PHYS100', 4, {
  title:'Cầu dây Wheatstone (Bài 4) — Đo điện trở & điện trở suất dây dẫn',
  buildDoc: buildLab4Doc,
  compute: computeLab4
});
})();
