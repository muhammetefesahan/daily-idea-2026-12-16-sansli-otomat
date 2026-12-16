import {
  KURALLAR, sayiOku, yuzde, sayiYaz, paraYaz, birdeYaz, olasilik, ayarHatasi, beklenenIcecek, efektifFiyat, indirim,
  enAzBir, kacAlim, cevir, simule, beklemeKutulari,
} from './core.mjs';

const $ = id => document.getElementById(id);
const ANAHTAR = 'sansli-otomat-v1';
const BOS_SAYAC = () => ({ odenen: 0, harcanan: 0, icilen: 0, kazanc: 0, kayipSeri: 0, enUzun: 0, gecmis: [] });

let durum = yukle();
function yukle() {
  const v = { ayar: { kural: 'ayni', hane: '4', birN: '50', fiyat: '25', zincir: false }, sayac: BOS_SAYAC() };
  try {
    const d = JSON.parse(localStorage.getItem(ANAHTAR));
    if (d && d.ayar && d.sayac) return { ayar: { ...v.ayar, ...d.ayar }, sayac: { ...v.sayac, ...d.sayac } };
  } catch { /* bozuk kayıt */ }
  return v;
}
function kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify(durum)); } catch { /* gizli pencere vb. */ } }

// Geçerli ayar (ya da hata)
function ayarOku() {
  const a = durum.ayar;
  const ayar = { kural: a.kural, hane: +a.hane, birN: sayiOku(a.birN), fiyat: sayiOku(a.fiyat) };
  const hata = ayarHatasi(ayar);
  return { ayar, hata, p: hata ? NaN : olasilik(ayar), zincir: !!a.zincir };
}
// p'ye göre yüzde basamağı: %5,0 · %0,10 · %0,010
const basamak = p => Math.min(4, Math.max(1, Math.ceil(-Math.log10(p * 100)) + 1));

// ---------- Ayarlar ----------
$('kural').innerHTML = Object.entries(KURALLAR).map(([k, v]) => `<option value="${k}">${v.ad}</option>`).join('');
for (const id of ['kural', 'hane', 'birN', 'fiyat']) {
  $(id).addEventListener('input', e => { durum.ayar[id] = e.target.value; ekranHazirla(); hesapla(); });
}
$('zincir').addEventListener('change', e => { durum.ayar.zincir = e.target.checked; hesapla(); });

// ---------- Otomat ----------
let donuyor = false;
const haneSay = () => +durum.ayar.hane;
function ekranYaz(h, sinif = '') {
  $('ekran').className = 'ekran' + (sinif ? ' ' + sinif : '');
  $('ekran').innerHTML = h.map(r => `<span>${r}</span>`).join('');
}
function ekranHazirla() { if (!donuyor) ekranYaz(Array(haneSay()).fill('–')); }
const bekle = ms => new Promise(r => setTimeout(r, ms));

function kaydetSonuc(kazandi, odendi, { gecmis = true } = {}) {
  const s = durum.sayac;
  if (odendi) { s.odenen++; s.harcanan += ayarOku().ayar.fiyat; s.icilen++; }
  if (kazandi) { s.kazanc++; s.icilen++; s.kayipSeri = 0; } else { s.kayipSeri++; s.enUzun = Math.max(s.enUzun, s.kayipSeri); }
  if (gecmis) { s.gecmis.push(kazandi ? 1 : 0); if (s.gecmis.length > 60) s.gecmis.splice(0, s.gecmis.length - 60); }
}

async function birKez() {
  const { ayar, hata, zincir } = ayarOku(); if (hata || donuyor) return;
  donuyor = true; dugmeler();
  let odendi = true;
  for (;;) {
    const c = cevir(ayar, Math.random);
    $('mesaj').className = 'mesaj'; $('mesaj').textContent = odendi ? 'Rakamlar dönüyor…' : 'Bedava içecek de çeviriyor…';
    // dönme: önce hepsi döner, sonra soldan sağa durur
    const bas = performance.now(), sure = 650, adim = 170;
    while (performance.now() - bas < sure + adim * ayar.hane) {
      const t = performance.now() - bas;
      ekranYaz(c.haneler.map((r, i) => (t > sure + adim * i ? r : Math.floor(Math.random() * 10))), 'donuyor');
      await bekle(55);
    }
    ekranYaz(c.haneler, c.kazandi ? 'kazandi' : '');
    kaydetSonuc(c.kazandi, odendi);
    $('mesaj').className = 'mesaj' + (c.kazandi ? ' iyi' : '');
    $('mesaj').textContent = c.kazandi ? '🎉 Kazandım! Bir içecek bedava.' : 'Olmadı. İçeceğimi aldım.';
    sayacCiz(); kaydet();
    if (!(c.kazandi && zincir)) break;
    odendi = false;
    await bekle(1100);
  }
  donuyor = false; dugmeler();
}

function cokKez(adet) {
  const { ayar, hata, zincir } = ayarOku(); if (hata || donuyor) return;
  let son = null, k = 0;
  for (let i = 0; i < adet; i++) {
    let odendi = true;
    for (;;) {
      son = cevir(ayar, Math.random);
      kaydetSonuc(son.kazandi, odendi);
      if (son.kazandi) k++;
      if (!(son.kazandi && zincir)) break;
      odendi = false;
    }
  }
  ekranYaz(son.haneler, son.kazandi ? 'kazandi' : '');
  $('mesaj').className = 'mesaj' + (k ? ' iyi' : '');
  $('mesaj').textContent = `${sayiYaz(adet)} kez para attım: ${k ? sayiYaz(k) + ' kez kazandım.' : 'hiç kazanamadım.'}`;
  sayacCiz(); kaydet();
}
$('bas').addEventListener('click', birKez);
$('on').addEventListener('click', () => cokKez(10));
$('yuz').addEventListener('click', () => cokKez(100));
$('bin').addEventListener('click', () => cokKez(1000));
$('sifirla').addEventListener('click', () => {
  durum.sayac = BOS_SAYAC(); kaydet(); ekranHazirla();
  $('mesaj').className = 'mesaj'; $('mesaj').textContent = 'Sayaçlar sıfırlandı.'; sayacCiz();
});
function dugmeler() {
  const kapali = donuyor || !!ayarOku().hata;
  for (const id of ['bas', 'on', 'yuz', 'bin', 'sifirla']) $(id).disabled = kapali && (id !== 'sifirla' || donuyor);
}

function sayacCiz() {
  const s = durum.sayac, { p, hata } = ayarOku();
  const tane = s.icilen ? paraYaz(s.harcanan / s.icilen) : '—';
  $('sayaclar').innerHTML = `
    <div><b>${sayiYaz(s.odenen)}</b><span>Para attım</span></div>
    <div><b>${sayiYaz(s.kazanc)}</b><span>Kazandım</span></div>
    <div><b>${sayiYaz(s.icilen)}</b><span>İçecek aldım</span></div>
    <div><b>${paraYaz(s.harcanan)}</b><span>Harcadım</span></div>
    <div><b>${tane}</b><span>İçecek başına ödediğim</span></div>
    <div><b>${sayiYaz(s.enUzun)}</b><span>En uzun kayıp serim</span></div>`;
  $('gecmis').innerHTML = s.gecmis.map(k => `<i${k ? ' class="k"' : ''} title="${k ? 'Kazandım' : 'Kaybettim'}"></i>`).join('');
  $('seriNot').innerHTML = !hata && s.kayipSeri > 0
    ? `Şu an <b>${sayiYaz(s.kayipSeri)}</b> kez üst üste kaybettim. Bir sonraki para atışta şansım yine <b>${yuzde(p, basamak(p))}</b>.`
    : '';
}

// ---------- Hesap ----------
let simZaman = null;
function hesapla() {
  kaydet();
  const { ayar, hata, p, zincir } = ayarOku();
  $('birNKutu').hidden = ayar.kural !== 'ozel';
  $('birN').classList.toggle('hatali', ayar.kural === 'ozel' && !(Number.isInteger(ayar.birN) && ayar.birN >= 2 && ayar.birN <= 1e6));
  $('fiyat').classList.toggle('hatali', !(ayar.fiyat > 0 && ayar.fiyat <= 100000));
  $('ayarHata').hidden = !hata; $('ayarHata').textContent = hata;
  dugmeler(); sayacCiz();
  if (hata) {
    $('ozet').innerHTML = '<div class="etiket">Kazanma şansım</div><div class="dev">—</div><p class="cumle">Önce otomatın kuralını düzeltmeliyim.</p>';
    for (const id of ['nSonuc', 'egri', 'hedefler', 'seriler', 'histo', 'histoNot']) $(id).innerHTML = '';
    return;
  }
  ozetCiz(p, ayar.fiyat, zincir);
  kacCiz(p, ayar.fiyat);
  clearTimeout(simZaman);
  $('histoNot').textContent = 'Benzetim çalışıyor…';
  simZaman = setTimeout(() => yanilgiCiz(ayar, p), 120);
}

function ozetCiz(p, fiyat, zincir) {
  const ef = efektifFiyat(fiyat, p, zincir), yari = kacAlim(p, 0.5);
  $('ozet').innerHTML = `
    <div class="etiket">Bir para atışta kazanma şansım</div>
    <div class="dev">${birdeYaz(p)} · ${yuzde(p, basamak(p))}</div>
    <p class="cumle">Ortalama <b>${sayiYaz(1 / p)}</b> kez para atınca bir kez kazanırım. ${paraYaz(fiyat)} fiyatlı içecek için ortalama <b>${paraYaz(ef)}</b> ödüyorum; gerçek indirim <b>${yuzde(indirim(p, zincir), basamak(p))}</b>.${zincir ? '' : ' Bedava içecek bir daha çevirmediği için indirim şanstan biraz küçük.'}</p>
    <div class="kutular">
      <div><b>${sayiYaz(beklenenIcecek(p, zincir), 4)}</b><span>Para başına ortalama içecek</span></div>
      <div><b>${paraYaz(fiyat - ef)}</b><span>İçecek başına ortalama kazancım</span></div>
      <div><b>${sayiYaz(yari)} kez</b><span>Yarı yarıya şans için para atmalıyım</span></div>
      <div><b>${paraYaz(yari * fiyat)}</b><span>Bunun bana maliyeti</span></div>
    </div>`;
}

// Kaydırıcı logaritmik: 1'den "%99 şans" sayısına kadar
let kacUst = 100;
const kaydirN = t => Math.max(1, Math.round(Math.exp((t / 1000) * Math.log(kacUst))));
$('n').min = 0; $('n').max = 1000; $('n').value = 600;
$('n').addEventListener('input', () => { const { p, hata, ayar } = ayarOku(); if (!hata) kacCiz(p, ayar.fiyat); });

function kacCiz(p, fiyat) {
  kacUst = Math.max(2, kacAlim(p, 0.99));
  const n = kaydirN(+$('n').value), q = enAzBir(p, n);
  $('nYaz').textContent = sayiYaz(n) + ' kez';
  $('nSonuc').innerHTML = `${sayiYaz(n)} kez para atınca (<b>${paraYaz(n * fiyat)}</b>) en az bir kez kazanma şansım <b>${yuzde(q)}</b>. Hiç kazanamama şansım ${yuzde(1 - q)}.`;
  // eğri
  const W = 400, H = 170, sol = 34, alt = 22, ust = 8, sag = 8;
  const x = v => sol + (v / kacUst) * (W - sol - sag), y = v => ust + (1 - v) * (H - ust - alt);
  let d = '';
  for (let i = 0; i <= 80; i++) { const v = (kacUst * i) / 80; d += (i ? 'L' : 'M') + x(v).toFixed(1) + ' ' + y(enAzBir(p, v)).toFixed(1); }
  const cizgi = q2 => `<line x1="${sol}" x2="${W - sag}" y1="${y(q2)}" y2="${y(q2)}" stroke="#3a1a1e" stroke-dasharray="3 4"/><text x="${sol - 4}" y="${y(q2) + 4}" text-anchor="end">%${q2 * 100}</text>`;
  $('egri').innerHTML = `${[0, 0.5, 0.9].map(cizgi).join('')}
    <line x1="${sol}" x2="${W - sag}" y1="${H - alt}" y2="${H - alt}" stroke="#3a1a1e"/>
    <text x="${sol}" y="${H - 6}">0</text><text x="${W - sag}" y="${H - 6}" text-anchor="end">${sayiYaz(kacUst)} kez</text>
    <path d="${d}" fill="none" stroke="#ffcf3a" stroke-width="2.5"/>
    <line x1="${x(n)}" x2="${x(n)}" y1="${y(q)}" y2="${H - alt}" stroke="#5fd7ff" stroke-width="1.5"/>
    <circle cx="${x(n)}" cy="${y(q)}" r="5" fill="#5fd7ff"/>`;
  $('hedefler').innerHTML = [0.5, 0.9, 0.99].map(h => {
    const m = kacAlim(p, h);
    return `<div><b>${sayiYaz(m)} kez</b><span>%${h * 100} şans için · ${paraYaz(m * fiyat)}</span></div>`;
  }).join('');
}

function yanilgiCiz(ayar, p) {
  const cevirme = Math.round(Math.min(2e6, Math.max(1e5, 3000 / p)));
  const m1 = Math.round(1 / p), m3 = Math.round(3 / p);
  const s = simule(ayar, cevirme, { tohum: 2026, seriler: [0, m1, m3] });
  const k = basamak(p);
  const en = Math.max(p * 2, ...s.seri.map(x => (x.deneme ? x.kazanma / x.deneme : 0)));
  $('seriler').innerHTML = s.seri.map(x => {
    const oran = x.deneme ? x.kazanma / x.deneme : 0;
    const ad = x.m === 0 ? 'Her para atışta' : `${sayiYaz(x.m)} kez üst üste kaybettikten sonra`;
    return `<div class="seri"><span>${ad}<small>${sayiYaz(x.deneme)} deneme · ${sayiYaz(x.kazanma)} kazanç</small></span>
      <span class="cubuk" title="Sarı çizgi: gerçek şans"><i style="width:${(oran / en) * 100}%"></i><em style="left:calc(${(p / en) * 100}% - 1px)"></em></span>
      <b>${x.deneme ? yuzde(oran, k) : '—'}</b></div>`;
  }).join('') + `<p class="not">Sarı çizgi gerçek şans (${yuzde(p, k)}). Uzun kayıp serisinden sonra da mavi çubuk onun çevresinde kalıyor: makine "borçlanmıyor".${s.seri[2].kazanma < 30 ? ' Bu oranda uzun seriler seyrek olduğu için son satırdaki sayı az denemeye dayanıyor; oynak olabilir.' : ''}</p>`;

  const kutu = beklemeKutulari(s.beklemeler, p, 10);
  const W = 400, H = 170, sol = 8, alt = 30, ust = 10;
  const bw = (W - sol * 2) / kutu.length, mx = Math.max(1, ...kutu.map(b => Math.max(b.sayi, b.teori)));
  const yy = v => ust + (1 - v / mx) * (H - ust - alt);
  const etiket = b => (b.ust === Infinity ? `${sayiYaz(b.alt)}+` : b.alt === b.ust ? sayiYaz(b.alt) : `${sayiYaz(b.alt)}–${sayiYaz(b.ust)}`);
  $('histo').innerHTML = kutu.map((b, i) => `
    <rect x="${sol + i * bw + 3}" y="${yy(b.sayi)}" width="${bw - 6}" height="${H - alt - yy(b.sayi)}" rx="3" fill="#5fd7ff" opacity=".8"/>
    <line x1="${sol + i * bw + 3}" x2="${sol + (i + 1) * bw - 3}" y1="${yy(b.teori)}" y2="${yy(b.teori)}" stroke="#ffcf3a" stroke-width="2.5"/>
    <text x="${sol + (i + 0.5) * bw}" y="${H - alt + 13}" text-anchor="middle" font-size="9">${etiket(b)}</text>`).join('')
    + `<text x="${W / 2}" y="${H - 3}" text-anchor="middle">kaç kez para atınca bir kazandım</text>`;
  $('histoNot').innerHTML = s.beklemeler.length
    ? `Benzetimde ${sayiYaz(s.cevirme)} kez çevirdim, ${sayiYaz(s.kazanc)} kez kazandım. Mavi çubuklar benzetim, sarı çizgiler hesap. Çubuklar soldan sağa azalıyor: kısa beklemeler uzunlardan daha sık. Yine de ortalama bekleme ${sayiYaz(1 / p)} çevirme, çünkü arada çok uzun bekleyişler de oluyor.`
    : 'Benzetimde hiç kazanç çıkmadı; şans çok küçük.';
}

function ciz() {
  const a = durum.ayar;
  $('kural').value = a.kural; $('hane').value = a.hane; $('birN').value = a.birN; $('fiyat').value = a.fiyat; $('zincir').checked = !!a.zincir;
  ekranHazirla(); hesapla();
}
ciz();
