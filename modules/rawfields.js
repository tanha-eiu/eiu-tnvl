/* =====================================================================
   Ô SỐ LIỆU THÔ CỦA TỪNG BÀI (giai đoạn 3)
   ---------------------------------------------------------------------
   Chỉ các ô giá trị ĐO TRỰC TIẾP trong phòng thí nghiệm và độ chính xác
   của dụng cụ. Δ, giá trị trung bình, đại lượng tính ra, hằng số cho sẵn
   KHÔNG thuộc số liệu thô.

   Khoá theo "môn-bài" (giống registerLabModule). Mỗi bài là một biểu thức
   chính quy so với mã ô (data-f). Sửa danh sách ô của một bài: chỉ sửa
   đúng dòng của bài đó trong file này.
   ===================================================================== */
var RAW_FIELDS = {
  /* Bài 1 — Đo các hằng số cơ bản: a, b, c, m từng lần đo + độ chính xác thước, cân */
  'PHYS101-1': /^(nhom|dong)-(acc[LM]|[abcm][123])$/,
  'PHYS100-1': /^(nhom|dong)-(acc[LM]|[abcm][123])$/,
  /* Bài 2 — Con lắc thuận nghịch: các chu kỳ T₁, T₂ đo được + độ chính xác đồng hồ, thước */
  'PHYS101-2': /^(wide-T2-\d+|lam-T[12]-\d+|pos-T[12]-[123]|acc-(T|lam))$/,
  'PHYS100-2': /^(wide-T2-\d+|lam-T[12]-\d+|pos-T[12]-[123]|acc-(T|lam))$/,
  /* Bài 3 — Moment quán tính: lực F, chu kỳ Tc, Tn + độ chính xác dụng cụ */
  'PHYS101-3': /^(F-\d+|Tc-\d+|Tn-\d+|acc-(d|F|phi|A))$/,
  /* Bài 4 — Va chạm trên đệm không khí: các thời gian t₁, t₁', t₂' */
  'PHYS101-4': /^(el|so)-(t1|t1p|t2p)-\d+$/,
  'PHYS100-3': /^(el|so)-(t1|t1p|t2p)-\d+$/,
  /* Bài 5 — Độ nhớt bi rơi: m₂, thời gian rơi từng lần + độ chính xác dụng cụ */
  'PHYS101-5': /^(m2-[1-9]|t25-[1-9]|tp-\d+-[1-9]|acc-(tk|t|nhiet|m|D|d1|d2))$/,
  /* Bài 6 — Cầu dây Wheatstone: l₁, l₂ + độ chính xác thước */
  'PHYS102-6': /^(l[12]-\d+|acc-l)$/,
  /* Bài 7 — Điện trở suất dây dẫn: l₁, l₂ + độ chính xác thước, thước kẹp */
  'PHYS102-7': /^(l[12]-\d+|acc-(l|d))$/,
  /* PHYS100 Bài 4 = Bài 6 (tab a) + Bài 7 (tab b) */
  'PHYS100-4': /^(a-l[12]-\d+|a-acc-l|b-l[12]-\d+|b-acc-(l|d))$/,
  /* Bài 8 — Điện dung quả cầu: U₁ đo được + độ chính xác điện trở */
  'PHYS102-8': /^r[12]-(u1-\d+|acc-R)$/,
  /* Bài 9 — Mạch cầu R, L: vị trí x từng lần + độ chính xác */
  'PHYS102-9': /^(r-x(680|2200)-[123]|l-x(2mh|9mh)-[123]|(r|l)-acc-xht)$/,
  /* Bài 10 — Mạch cầu C: vị trí x từng lần + độ chính xác */
  'PHYS102-10': /^(x(10nf|100nf)-[123]|acc-xht)$/,
  /* PHYS100 Bài 5 = Bài 9 (tab r, l) + Bài 10 (tab c) */
  'PHYS100-5': /^(r-x(680|2200)-[123]|l-x(2mh|9mh)-[123]|c-x(10nf|100nf)-[123]|(r|l|c)-acc-xht)$/,
  /* PHYS103 Bài 9 — Stefan–Boltzmann: I, U, Utherm đo được + độ chính xác đồng hồ */
  'PHYS103-9': /^(b1-[IU]-\d+|b2-[UI]-\d+|b2-Uth-\d+|acc-(mA|mV|V20|A20|V2)-[dna]|acc-div)$/,
  /* Bài 10 — Thấu kính: D₀ (Silbermann), d, e (Bessel) từng lần + độ chính xác */
  'PHYS103-10': /^(s-D0-[123]|b-[de]-[123]|acc-ccx)$/,
  /* Bài 11 — g₂, b₂, d từng lần + độ chính xác */
  'PHYS103-11': /^(g2-[123]|b2-[123]|d-[123]|acc-ccx-(ht|pk|th))$/,
  /* Bài 12 — e/m: U, I từng lần + độ chính xác đồng hồ */
  'PHYS103-12': /^(r0[345]-(u|I)-\d+|acc-[VA]-[dna])$/,
  /* Bài 13 — Giao thoa: B, b, p từng lần + độ chính xác */
  'PHYS103-13': /^([Bbp]-[123]|[Bbp]-dht|f-dht)$/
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
