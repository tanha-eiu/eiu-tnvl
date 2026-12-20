/* =====================================================================
   Ô SỐ LIỆU THÔ CỦA TỪNG BÀI (giai đoạn 3)
   ---------------------------------------------------------------------
   Chỉ các ô giá trị ĐO TRỰC TIẾP trong phòng thí nghiệm. Độ chính xác,
   sai số dụng cụ Δ, giá trị trung bình, đại lượng tính ra, hằng số cho sẵn
   KHÔNG thuộc số liệu thô.

   Khoá theo "môn-bài" (giống registerLabModule). Mỗi bài là một biểu thức
   chính quy so với mã ô (data-f). Sửa danh sách ô của một bài: chỉ sửa
   đúng dòng của bài đó trong file này.
   ===================================================================== */
var RAW_FIELDS = {
  /* Bài 1 — Hằng số cơ bản: a, b, c, m từng lần đo (khối nhôm, khối đồng) */
  'PHYS101-1': /^(nhom|dong)-[abcm][123]$/,
  'PHYS100-1': /^(nhom|dong)-[abcm][123]$/,
  /* Bài 2 — Con lắc thuận nghịch: chu kỳ T₁, T₂ đo được ở 3 bảng */
  'PHYS101-2': /^(wide-T2-\d+|lam-T[12]-\d+|pos-T[12]-[123])$/,
  'PHYS100-2': /^(wide-T2-\d+|lam-T[12]-\d+|pos-T[12]-[123])$/,
  /* Bài 3 — Moment quán tính: F tại 6 góc φ; Tc, Tn tại 5 vị trí a */
  'PHYS101-3': /^(F-\d+|Tc-\d+|Tn-\d+)$/,
  /* Bài 4 — Va chạm: các thời gian t₁, t₁', t₂' */
  'PHYS101-4': /^(el|so)-(t1|t1p|t2p)-\d+$/,
  'PHYS100-3': /^(el|so)-(t1|t1p|t2p)-\d+$/,
  /* Bài 5 — Độ nhớt: m₂ × 3; t ở 25 °C × 5; t ở 30–50 °C */
  'PHYS101-5': /^(m2-[1-9]|t25-[1-9]|tp-\d+-[1-9])$/,
  /* Bài 6A — Wheatstone: l₁, l₂ × 4 cách ghép */
  'PHYS102-6': /^l[12]-\d+$/,
  /* Bài 6B — Điện trở suất: l₁, l₂ × 5 dây */
  'PHYS102-7': /^l[12]-\d+$/,
  /* PHYS100 Bài 4 = 6A (tab a) + 6B (tab b) */
  'PHYS100-4': /^[ab]-l[12]-\d+$/,
  /* Bài 7 — Điện dung quả cầu: U₁ × 8 mức U₂ cho R1, R2 */
  'PHYS102-8': /^r[12]-u1-\d+$/,
  /* Bài 8A — Mạch cầu R, L: vị trí x từng lần */
  'PHYS102-9': /^(r-x(680|2200)-[123]|l-x(2mh|9mh)-[123])$/,
  /* Bài 8B — Mạch cầu C: vị trí x từng lần */
  'PHYS102-10': /^x(10nf|100nf)-[123]$/,
  /* PHYS100 Bài 5 = 8A (tab r, l) + 8B (tab c) */
  'PHYS100-5': /^(r-x(680|2200)-[123]|l-x(2mh|9mh)-[123]|c-x(10nf|100nf)-[123])$/,
  /* Bài 9 — Stefan–Boltzmann: I, U (bảng 1); U, I, Utherm (bảng 2) */
  'PHYS103-9': /^(b1-[IU]-\d+|b2-(U|I|Uth)-\d+)$/,
  /* Bài 10A — Thấu kính hội tụ: D₀ (Silbermann); d, e (Bessel) */
  'PHYS103-10': /^(s-D0-[123]|b-[de]-[123])$/,
  /* Bài 10B — Thấu kính phân kỳ: g₂, b₂, d */
  'PHYS103-11': /^(g2-[123]|b2-[123]|d-[123])$/,
  /* Bài 11 — e/m: U, I tại r = 3, 4, 5 cm */
  'PHYS103-12': /^r0[345]-(u|I)-\d+$/,
  /* Bài 12 — Giao thoa: B, b, p từng lần */
  'PHYS103-13': /^[Bbp]-[123]$/
};

function rawRegex(course, lab){ return RAW_FIELDS[course+'-'+lab] || null; }

/* Danh sách mã ô số liệu thô của một bài: dựng mẫu báo cáo rồi lọc mã ô. */
var RAW_KEY_CACHE = {};
function rawKeysFor(course, lab){
  var id=course+'-'+lab;
  if(RAW_KEY_CACHE[id]) return RAW_KEY_CACHE[id];
  var re=rawRegex(course,lab), mod=getLabModule(course,lab);
  if(!re || !mod) return (RAW_KEY_CACHE[id]=[]);
  var d=document.createElement('div'); d.innerHTML=mod.buildDoc('view');
  var keys=[];
  d.querySelectorAll('[data-f]').forEach(function(el){ var k=el.dataset.f; if(re.test(k) && keys.indexOf(k)<0) keys.push(k); });
  return (RAW_KEY_CACHE[id]=keys);
}
