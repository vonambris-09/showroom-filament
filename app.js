// Showroom vật liệu in 3D – đọc du-lieu.json (app xưởng tự dựng từ kho nhựa thật, rồi đưa lên GitHub).
'use strict';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const boDau = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
const NHOM = ['PLA', 'PETG', 'ABS', 'ASA', 'TPU', 'PA', 'PC', 'Khác'];
const MO_TA = {
  PLA: 'Dễ in, bề mặt đẹp, nhiều màu – đồ trang trí, mô hình, móc khoá.',
  PETG: 'Bền, dẻo dai, chịu nước – đồ dùng hằng ngày, chi tiết chịu lực.',
  ABS: 'Cứng, chịu nhiệt tốt – vỏ hộp, chi tiết máy.',
  ASA: 'Chịu nắng mưa, không ngả màu – đồ dùng ngoài trời.',
  TPU: 'Mềm dẻo như cao su – ốp, đệm, dây đeo.',
  PA: 'Nylon – rất bền, chịu mài mòn.',
  PC: 'Polycarbonate – rất cứng, chịu va đập.',
  Khác: 'Vật liệu đặc biệt.',
};
const TINH_TRANG = { nhieu: ['Còn hàng', 'con'], co: ['Còn hàng', 'con'], it: ['Sắp hết', 'it'], het: ['Hết hàng', 'het'] };

let du = null, loc = '', tim = '';
let chiCon = true;

function sangToi(hex) {
  const m = /^#?([0-9a-f]{6})/i.exec(hex || '');
  if (!m) return false;
  const n = parseInt(m[1], 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 200;
}

function the(v) {
  const [nhan, lop] = TINH_TRANG[v.tinh_trang] || TINH_TRANG.co;
  const anh = v.anh
    ? `<img src="${esc(v.anh)}" alt="${esc(v.loai)} ${esc(v.mau)}" loading="lazy" decoding="async">`
    : `<span class="cuon${sangToi(v.hex) ? ' sang' : ''}" style="--mau:${esc(v.hex || '#c9c4ba')}" aria-hidden="true"><i></i></span>`;
  return `<article class="the ${lop}">
    <div class="anh">${anh}<span class="tt ${lop}">${nhan}</span></div>
    <div class="chu">
      <h3><span class="cham" style="background:${esc(v.hex || '#c9c4ba')}"></span>${esc(v.mau)}</h3>
      <p>${esc(v.loai)}${v.hang ? ' · ' + esc(v.hang) : ''}</p>
    </div>
  </article>`;
}

function ve() {
  if (!du) return;
  const q = boDau(tim);
  const hop = du.vat_lieu.filter((v) => (!chiCon || v.tinh_trang !== 'het') && (!q || boDau(`${v.mau} ${v.hang} ${v.loai}`).includes(q)));
  const dem = {};
  for (const v of hop) dem[v.nhom] = (dem[v.nhom] || 0) + 1;
  const coNhom = NHOM.filter((n) => dem[n]);
  if (loc && !dem[loc]) loc = '';
  $('#nhom').innerHTML = [`<button type="button" data-nhom="" aria-pressed="${!loc}">Tất cả <b>${hop.length}</b></button>`,
    ...coNhom.map((n) => `<button type="button" data-nhom="${n}" aria-pressed="${loc === n}">${n} <b>${dem[n]}</b></button>`)].join('');
  const hien = hop.filter((v) => !loc || v.nhom === loc);
  if (!hien.length) {
    $('#ds').innerHTML = `<div class="rong"><p>Không có màu nào khớp.</p>${chiCon ? '<button type="button" data-xem-het>Xem cả màu đang hết hàng</button>' : ''}</div>`;
    return;
  }
  $('#ds').innerHTML = NHOM.filter((n) => hien.some((v) => v.nhom === n)).map((n) => {
    const ds = hien.filter((v) => v.nhom === n);
    return `<section class="nhom">
      <div class="nhom-dau"><h2>${n}</h2><span>${ds.length} màu</span><p>${esc(MO_TA[n] || '')}</p></div>
      <div class="luoi">${ds.map(the).join('')}</div>
    </section>`;
  }).join('');
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-nhom]');
  if (b) { loc = b.dataset.nhom; ve(); return; }
  if (e.target.closest('[data-xem-het]')) { chiCon = false; $('#chi-con').checked = false; ve(); }
});
$('#tim').addEventListener('input', (e) => { tim = e.target.value; ve(); });
$('#chi-con').addEventListener('change', (e) => { chiCon = e.target.checked; ve(); });

fetch('du-lieu.json', { cache: 'no-cache' })
  .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
  .then((j) => {
    du = j;
    const shop = j.shop || {};
    if (shop.ten) { $('#ten-shop').textContent = shop.ten; document.title = `${shop.ten} – kho vật liệu in 3D`; }
    const luc = new Date(j.cap_nhat);
    const con = j.vat_lieu.filter((v) => v.tinh_trang !== 'het').length;
    $('#cap-nhat').textContent = `${con} / ${j.vat_lieu.length} màu đang có · cập nhật ${isNaN(luc) ? '' : luc.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })}`;
    const sdt = String(shop.zalo || '').replace(/[^\d]/g, '');
    if (sdt) { $('#zalo').href = 'https://zalo.me/' + sdt; $('#zalo').hidden = false; }
    ve();
  })
  .catch(() => {
    $('#cap-nhat').textContent = 'Chưa tải được danh sách – thử tải lại trang.';
    $('#ds').innerHTML = '<div class="rong"><p>Không tải được danh sách vật liệu.</p></div>';
  });
