// Şanslı Otomat: hesap çekirdeği (ekrana dokunmaz, testlenir)

export const KURALLAR = {
  ayni: { ad: 'Bütün rakamlar aynı (1111, 2222 …)' },
  yedi: { ad: 'Bütün rakamlar 7 (7777)' },
  ozel: { ad: 'Makinenin yazdığı oran (N\'de 1)' },
};

export const sayiOku = s => {
  const t = String(s ?? '').trim().replace(/\s/g, '').replace(/[₺¥$€]/g, '');
  if (!/^\d+([.,]\d+)?$/.test(t)) return NaN;
  return Number(t.replace(',', '.'));
};

const tr = (x, k = 0) => x.toLocaleString('tr-TR', { minimumFractionDigits: k, maximumFractionDigits: k });
export const yuzde = (x, k = 1) => {
  const v = x * 100;
  if (v > 0 && v < 10 ** -k) return '%' + tr(10 ** -k, k) + "'ten az";
  return '%' + tr(v, k);
};
export const sayiYaz = (x, k = 0) => tr(x, k);
export const paraYaz = x => tr(x, 2) + ' ₺';

// "N'de 1" yazımı
export const birdeYaz = p => (p > 0 ? `${tr(Math.round(1 / p))}'de 1` : 'hiç');

/** Bir basışta kazanma olasılığı */
export function olasilik({ kural, hane, birN }) {
  if (kural === 'ayni') return 10 / 10 ** hane;
  if (kural === 'yedi') return 1 / 10 ** hane;
  return birN >= 1 ? 1 / birN : NaN;
}

export function ayarHatasi({ kural, hane, birN, fiyat }) {
  if (!(kural in KURALLAR)) return 'Kural seçilmeli.';
  if (![2, 3, 4, 5].includes(hane)) return 'Ekran 2 ile 5 haneli olabilir.';
  if (kural === 'ozel' && !(Number.isInteger(birN) && birN >= 2 && birN <= 1e6)) return 'Oran 2 ile 1.000.000 arasında bir tam sayı olmalı (örneğin 50 yazarsam 50\'de 1).';
  if (!(fiyat > 0 && fiyat <= 100000)) return 'Fiyat 0\'dan büyük olmalı.';
  return '';
}

/**
 * Bir kez para atınca ortalama kaç içecek alırım?
 * zincir yoksa: 1 + p (bedava içecek bir daha çevirmez)
 * zincir varsa: bedava içecek de çevirir, 1 + p + p² + … = 1 / (1 − p)
 */
export const beklenenIcecek = (p, zincir) => (zincir ? 1 / (1 - p) : 1 + p);
export const efektifFiyat = (fiyat, p, zincir) => fiyat / beklenenIcecek(p, zincir);
export const indirim = (p, zincir) => 1 - 1 / beklenenIcecek(p, zincir); // zincirsiz p/(1+p), zincirli p

/** n kez para atınca en az bir kez kazanma olasılığı */
export const enAzBir = (p, n) => 1 - (1 - p) ** n;
/** en az bir kez kazanma olasılığı q'ya ulaşmak için gereken en az para atma sayısı */
export function kacAlim(p, q) {
  if (!(p > 0) || !(q > 0)) return 0;
  if (p >= 1) return 1;
  let n = Math.ceil(Math.log(1 - q) / Math.log(1 - p));
  // kayan nokta yuvarlamasına karşı sınırı düzelt
  while (n > 1 && enAzBir(p, n - 1) >= q) n--;
  while (enAzBir(p, n) < q) n++;
  return n;
}

// ---------- Rastgelelik (tohumlu, testler tekrarlanabilsin) ----------
export function rastgele(tohum = 1) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hepsiAyni = h => h.every(x => x === h[0]);

/**
 * Ekranı bir kez çevirir. "ayni" ve "yedi" kurallarında rakamlar gerçekten rastgele dönüp kural
 * onlara bakılarak uygulanır. "ozel"de önce kazanıp kazanmadığı çekilir, ekran ona uygun yazılır.
 */
export function cevir({ kural, hane, birN }, rnd) {
  const rakam = () => Math.floor(rnd() * 10);
  if (kural === 'ozel') {
    const kazandi = rnd() < 1 / birN;
    let h;
    if (kazandi) { const r = rakam(); h = Array(hane).fill(r); } else {
      do h = Array.from({ length: hane }, rakam); while (hepsiAyni(h));
    }
    return { haneler: h, kazandi };
  }
  const h = Array.from({ length: hane }, rakam);
  return { haneler: h, kazandi: kural === 'yedi' ? h.every(x => x === 7) : hepsiAyni(h) };
}

/**
 * "adet" kez para atar. Kazanınca bedava içecek verir; zincir açıksa bedava içecek de çevirir.
 * Ayrıca her çevirmede "o ana kadar arka arkaya kaç kez kaybettim" sayısını tutup
 * uzun kayıp serisinden sonra kazanma oranının değişip değişmediğine bakar.
 */
export function simule(ayar, adet, { tohum = 1, zincir = false, seriler = [0, 10, 50, 100] } = {}) {
  const rnd = rastgele(tohum);
  let icilen = 0, kazanc = 0, cevirme = 0, kayipSeri = 0, son = 0;
  const beklemeler = [];
  const seri = seriler.map(m => ({ m, deneme: 0, kazanma: 0 }));
  const bir = () => {
    const c = cevir(ayar, rnd);
    cevirme++;
    for (const s of seri) if (kayipSeri >= s.m) { s.deneme++; if (c.kazandi) s.kazanma++; }
    if (c.kazandi) { kazanc++; beklemeler.push(cevirme - son); son = cevirme; kayipSeri = 0; } else kayipSeri++;
    return c.kazandi;
  };
  for (let i = 0; i < adet; i++) {
    icilen++;
    let k = bir();
    while (k) { icilen++; k = zincir ? bir() : false; }
  }
  return { odenen: adet, icilen, kazanc, cevirme, beklemeler, seri };
}

/** Bekleme sürelerini (kaç çevirmede bir kazandım) kutulara böler; teorik geometrik dağılımla birlikte */
export function beklemeKutulari(beklemeler, p, kutu = 12) {
  if (!(p > 0)) return [];
  const genislik = Math.max(1, Math.ceil(kacAlim(p, 0.95) / kutu));
  const k = Array.from({ length: kutu }, (_, i) => ({ alt: i * genislik + 1, ust: (i + 1) * genislik, sayi: 0, teori: 0 }));
  k[kutu - 1].ust = Infinity;
  for (const b of beklemeler) k[Math.min(kutu - 1, Math.floor((b - 1) / genislik))].sayi++;
  for (const x of k) {
    // P(alt ≤ X ≤ ust) = (1−p)^(alt−1) − (1−p)^ust
    x.teori = beklemeler.length * ((1 - p) ** (x.alt - 1) - (x.ust === Infinity ? 0 : (1 - p) ** x.ust));
  }
  return k;
}
