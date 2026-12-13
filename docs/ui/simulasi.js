// Snapshot untuk pratinjau offline. Acuan: database/seed_baseline.sql.
// proposal: SRS kiriman tim, bagian 2.3. Bukan perubahan bobot produksi.
const criteria = [
  { code: 'C1', name: 'Harga beli', type: 'Cost', base: 30, proposal: 30,
    color: '#29654f', icon: 'tag', detail: 'Harga penawaran per kilogram dalam rupiah.' },
  { code: 'C2', name: 'Kualitas biji', type: 'Benefit', base: 30, proposal: 35,
    color: '#d08132', icon: 'sprout', detail: 'Mutu dan konsistensi biji pada skala 1–5.' },
  { code: 'C3', name: 'Jarak kulakan', type: 'Cost', base: 15, proposal: 15,
    color: '#889353', icon: 'map-pin', detail: 'Jarak ke lokasi supplier dalam kilometer, minimal 0,5 km.' },
  { code: 'C4', name: 'Ketersediaan stok', type: 'Benefit', base: 15, proposal: 10,
    color: '#bb5642', icon: 'package-open', detail: 'Kepastian pasokan saat dibutuhkan, pada skala 1–5.' },
  { code: 'C5', name: 'Minimal pembelian', type: 'Cost', base: 10, proposal: 10,
    color: '#68544a', icon: 'scale', detail: 'Jumlah minimum pembelian per pesanan dalam kilogram.' },
];

const $ = selector => document.querySelector(selector);
const formatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const percent = value => formatter.format(value) + '%';
const sum = values => values.reduce((a, b) => a + b, 0);
const normalize = values => {
  const total = sum(values);
  return values.map(value => value * 100 / total);
};
const base = criteria.map(item => item.base);
const reference = normalize(base);
let weights = [...base];
let shares = [...reference];
let active = -1;

function highlight(index) {
  active = index;
  controls.forEach(({ segment, label }, i) => {
    segment.classList.toggle('lit', index === i);
    label.classList.toggle('lit', index === i);
  });
  $('.readout strong').textContent = index < 0 ? '100%' : percent(shares[index]);
  $('.readout span').textContent = index < 0 ? 'Total bobot' : criteria[index].name;
}

function createControl(item, index) {
  const { name, code, icon, color, type } = item;
  const row = document.createElement('div');
  row.className = 'row';
  row.style.setProperty('--tone', color);
  row.innerHTML = `
    <div class="symbol"><img alt="" width="22" height="22" src="assets/${icon}.svg"></div>
    <label for="${code}">${name}<small>${code} <span>·</span> ${type}<em aria-hidden="true"></em></small></label>
    <input id="${code}" type="range" min="1" max="100" step="1">
    <input type="number" aria-label="Poin ${name}" min="1" max="100" step="1" inputmode="numeric" required>`;
  $('#rows').append(row);
  const [slider, number] = row.querySelectorAll('input');
  const segment = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  for (const [attr, value] of Object.entries({cx:110, cy:110, r:87, pathLength:100, stroke:color})) {
    segment.setAttribute(attr, value);
  }
  $('#chart').append(segment);
  const label = document.createElement('li');
  label.innerHTML = `<b style="background:${color}"></b>${name}<strong></strong>`;
  $('#legend').append(label);
  for (const element of [row, label, segment]) {
    element.onpointerenter = () => highlight(index);
    element.onpointerleave = () => highlight(-1);
  }
  for (const input of [slider, number]) {
    input.onfocus = () => highlight(index);
    input.oninput = () => {
      if (!input.validity.valid) return;
      weights[index] = input.valueAsNumber;
      render(input);
    };
    input.onblur = () => {
      if (!input.validity.valid) {
        input.value = weights[index];
        $('#message').textContent = 'Gunakan angka bulat 1–100. Nilai terakhir dipulihkan.';
      }
      highlight(-1);
    };
  }
  number.onkeydown = event => { if (event.key === 'Enter') number.blur(); };
  const definition = document.createElement('details');
  definition.innerHTML = `<summary>${code} · ${name}</summary><p>${item.detail} ${type === 'Cost' ? 'Lebih rendah lebih baik.' : 'Lebih tinggi lebih baik.'}</p>`;
  $('#definitions').append(definition);
  return { slider, number, segment, label, mobileShare: row.querySelector('em') };
}

const controls = criteria.map(createControl);

function render(source) {
  $('#message').textContent = '';
  shares = normalize(weights);
  $('#preset').value = ['base','proposal'].find(key => criteria.every((item,i) => item[key] === weights[i])) || 'custom';
  let offset = 0;
  controls.forEach(({ slider, number, segment, label, mobileShare }, i) => {
    slider.value = weights[i];
    if (source !== number) number.value = weights[i];
    slider.style.setProperty('--progress', `${(weights[i]-1)/99*100}%`);
    slider.setAttribute('aria-valuetext', `${weights[i]} poin, ${percent(shares[i])} dari total`);
    // Gunakan satuan panjang lingkaran supaya sela tidak menutupi porsi kecil.
    const gap = Math.min(0.55, shares[i] / 4);
    segment.style.strokeDasharray = `${shares[i] - gap} 100`;
    segment.style.strokeDashoffset = -offset - gap / 2;
    offset += shares[i];
    label.querySelector('strong').textContent = percent(shares[i]);
    mobileShare.textContent = ` · ${percent(shares[i])}`;
  });
  highlight(active);
}

function compare() {
  const max = Math.max(...reference, ...shares);
  const deltas = shares.map((share, i) => Number((share - reference[i]).toFixed(2)));
  $('#pairs').innerHTML = criteria.map(({ name, color }, i) => {
    const delta = deltas[i];
    const bar = (share, tone) => `<div class="track"><b style="width:${share/max*100}%;background:${tone}"></b><span>${percent(share)}</span></div>`;
    return `<div class="pair"><div>${name}<small>${delta ? (delta > 0 ? '+' : '') + formatter.format(delta) + ' poin' : 'Tetap'}</small></div>
      <div>${bar(reference[i], '#cccac0')}${bar(shares[i], color)}</div></div>`;
  }).join('');
  $('#changes').textContent = deltas.some(Boolean) ? 'Selisih dinyatakan dalam poin persentase setelah normalisasi.' : 'Komposisi sama dengan acuan. Ubah bobot untuk melihat selisih.';
}

const views = {
  simulasi: ['#editor', 'Simulasi bobot', $('#subtitle').textContent],
  bandingkan: ['#comparison', 'Perbandingan', 'Lihat perubahan porsi setiap kriteria terhadap acuan v1.1.'],
  kriteria: ['#glossary', 'Kriteria penilaian', 'Pelajari satuan dan arah penilaian untuk setiap kriteria.'],
};
function showView() {
  const key = location.hash.substring(1);
  const view = Object.hasOwn(views, key) ? key : 'simulasi';
  const [, title, subtitle] = views[view];
  document.title = `${title} · Warkop Mandiri`;
  $('h1').textContent = title;
  $('#subtitle').textContent = subtitle;
  Object.entries(views).forEach(([id, [panel]]) => {
    $(panel).hidden = id !== view;
    const link = $(`nav a[href="#${id}"]`);
    if (view === id) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  highlight(-1);
  if (view === 'bandingkan') compare();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', showView);
document.querySelectorAll('.edit').forEach(button => button.onclick = () => { location.hash = 'simulasi'; });
$('#preset').onchange = event => {
  weights = criteria.map(item => item[event.target.value]);
  render();
};
$('#reset').onclick = () => {
  weights = [...base];
  render();
  $('#message').textContent = 'Bobot kembali ke acuan v1.1.';
};
$('#guide').onclick = () => $('dialog').showModal();
$('#close').onclick = () => $('dialog').close();
$('#export').onclick = () => {
  const csv = ['kode,kriteria,tipe,acuan_persen,simulasi_poin,simulasi_persen',
    ...criteria.map(({ code, name, type }, i) => [code, name, type, reference[i], weights[i], shares[i].toFixed(6)].join(','))];
  const link = document.createElement('a');
  link.download = 'simulasi-bobot.csv';
  link.href = URL.createObjectURL(new Blob([csv.join('\r\n')], {type:'text/csv;charset=utf-8'}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
render();
showView();
