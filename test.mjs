import assert from 'node:assert/strict';
import {
  sayiOku, yuzde, birdeYaz, paraYaz, olasilik, ayarHatasi, beklenenIcecek, efektifFiyat, indirim, enAzBir, kacAlim,
  rastgele, cevir, simule, beklemeKutulari,
} from './core.mjs';

let sayac = 0;
const kontrol = (ad, fn) => { try { fn(); sayac++; } catch (e) { console.error('✗ ' + ad); throw e; } };
const yakin = (a, b, tol = 1e-12, ad = '') => assert.ok(Math.abs(a - b) <= tol, `${ad} ${a} ≉ ${b} (±${tol})`);

kontrol('sayı ve yazım', () => {
  assert.equal(sayiOku('25'), 25);
  assert.equal(sayiOku('27,50 ₺'), 27.5);
  assert.ok(Number.isNaN(sayiOku('abc')));
  assert.ok(Number.isNaN(sayiOku('-3')));
  assert.equal(yuzde(0.01), '%1,0');
  assert.equal(yuzde(0.00001), "%0,1'ten az");
  assert.equal(birdeYaz(0.001), "1.000'de 1");
  assert.equal(birdeYaz(1 / 50), "50'de 1");
  assert.equal(paraYaz(27.5), '27,50 ₺');
});

kontrol('kazanma olasılığı', () => {
  // 4 hanede bütün rakamlar aynı: 0000…9999 içinde 10 sayı
  yakin(olasilik({ kural: 'ayni', hane: 4 }), 10 / 10000);
  yakin(olasilik({ kural: 'ayni', hane: 3 }), 1 / 100);
  yakin(olasilik({ kural: 'yedi', hane: 4 }), 1 / 10000);
  yakin(olasilik({ kural: 'ozel', hane: 4, birN: 50 }), 0.02);
  assert.ok(Number.isNaN(olasilik({ kural: 'ozel', hane: 4, birN: 0 })));
});

kontrol('ayar hataları', () => {
  const iyi = { kural: 'ayni', hane: 4, birN: 50, fiyat: 25 };
  assert.equal(ayarHatasi(iyi), '');
  assert.match(ayarHatasi({ ...iyi, hane: 7 }), /hane/);
  assert.match(ayarHatasi({ ...iyi, kural: 'ozel', birN: 1 }), /Oran/);
  assert.match(ayarHatasi({ ...iyi, kural: 'ozel', birN: 2.5 }), /Oran/);
  assert.equal(ayarHatasi({ ...iyi, kural: 'ozel', birN: 2 }), '');
  assert.match(ayarHatasi({ ...iyi, fiyat: 0 }), /Fiyat/);
  assert.match(ayarHatasi({ ...iyi, kural: 'x' }), /Kural/);
});

kontrol('beklenen içecek, gerçek fiyat ve indirim', () => {
  const p = 0.02;
  yakin(beklenenIcecek(p, false), 1.02);
  yakin(beklenenIcecek(p, true), 1 / 0.98);
  yakin(efektifFiyat(51, p, false), 50);
  // zincirli indirim tam p, zincirsiz p/(1+p)
  yakin(indirim(p, true), p, 1e-15);
  yakin(indirim(p, false), p / (1 + p), 1e-15);
  assert.ok(indirim(p, false) < p);
  yakin(beklenenIcecek(0, true), 1);
});

kontrol('en az bir kez kazanma ve gereken alım sayısı', () => {
  yakin(enAzBir(0.5, 2), 0.75);
  yakin(enAzBir(0.001, 0), 0);
  // 1/1000'de: %50 için 693 alım (ln 2 / 0,001 ≈ 693,1)
  assert.equal(kacAlim(0.001, 0.5), 693);
  assert.ok(enAzBir(0.001, 693) >= 0.5 && enAzBir(0.001, 692) < 0.5);
  for (const p of [0.5, 0.1, 0.02, 0.001, 1e-4]) for (const q of [0.5, 0.9, 0.99]) {
    const n = kacAlim(p, q);
    assert.ok(enAzBir(p, n) >= q, `${p} ${q}`);
    assert.ok(n === 1 || enAzBir(p, n - 1) < q, `${p} ${q} en az`);
  }
  assert.equal(kacAlim(1, 0.9), 1);
  assert.equal(kacAlim(0, 0.9), 0);
});

kontrol('tohumlu rastgelelik tekrarlanır ve [0,1) içinde', () => {
  const a = rastgele(7), b = rastgele(7), c = rastgele(8);
  const x = Array.from({ length: 1000 }, a), y = Array.from({ length: 1000 }, b);
  assert.deepEqual(x, y);
  assert.notDeepEqual(x.slice(0, 5), Array.from({ length: 5 }, c));
  assert.ok(x.every(v => v >= 0 && v < 1));
  const ort = x.reduce((s, v) => s + v, 0) / x.length;
  assert.ok(Math.abs(ort - 0.5) < 0.03);
});

kontrol('ekran kurala uyar', () => {
  const rnd = rastgele(3);
  for (const ayar of [{ kural: 'ayni', hane: 4 }, { kural: 'yedi', hane: 3 }, { kural: 'ozel', hane: 4, birN: 5 }]) {
    for (let i = 0; i < 3000; i++) {
      const c = cevir(ayar, rnd);
      assert.equal(c.haneler.length, ayar.hane);
      assert.ok(c.haneler.every(r => Number.isInteger(r) && r >= 0 && r <= 9));
      const ayni = c.haneler.every(r => r === c.haneler[0]);
      if (ayar.kural === 'yedi') assert.equal(c.kazandi, c.haneler.every(r => r === 7));
      else assert.equal(c.kazandi, ayni); // "ozel"de de ekran kazanmayla tutarlı
    }
  }
});

kontrol('benzetim teoriyle uyuşur (zincirsiz ve zincirli)', () => {
  const ayar = { kural: 'ozel', hane: 4, birN: 20 }, p = 0.05, N = 200000;
  for (const zincir of [false, true]) {
    const s = simule(ayar, N, { tohum: 11, zincir });
    assert.equal(s.odenen, N);
    assert.equal(s.icilen, N + s.kazanc);
    // içecek/ödeme oranı beklenene yakın (standart sapmanın ~4 katı pay)
    yakin(s.icilen / N, beklenenIcecek(p, zincir), 0.004, String(zincir));
    yakin(s.kazanc / s.cevirme, p, 0.002);
    if (!zincir) assert.equal(s.cevirme, N);
    else assert.ok(s.cevirme > N);
    assert.equal(s.beklemeler.length, s.kazanc);
  }
  // 4 hane "hepsi aynı" kuralı gerçekten 1/1000
  const t = simule({ kural: 'ayni', hane: 4 }, 400000, { tohum: 5 });
  yakin(t.kazanc / t.cevirme, 0.001, 0.0002);
});

kontrol('kumarbaz yanılgısı: uzun kayıp serisi şansı artırmaz', () => {
  const s = simule({ kural: 'ozel', hane: 4, birN: 20 }, 300000, { tohum: 21, seriler: [0, 20, 60] });
  assert.equal(s.seri[0].deneme, s.cevirme);
  for (const x of s.seri) {
    assert.ok(x.deneme > 1000, `m=${x.m} az deneme`);
    yakin(x.kazanma / x.deneme, 0.05, 0.01, `m=${x.m}`);
  }
  // seri arttıkça deneme sayısı azalır
  assert.ok(s.seri[0].deneme > s.seri[1].deneme && s.seri[1].deneme > s.seri[2].deneme);
});

kontrol('bekleme kutuları', () => {
  const p = 0.05;
  const s = simule({ kural: 'ozel', hane: 4, birN: 20 }, 100000, { tohum: 4 });
  const k = beklemeKutulari(s.beklemeler, p);
  assert.equal(k.length, 12);
  assert.equal(k.reduce((t, x) => t + x.sayi, 0), s.beklemeler.length);
  yakin(k.reduce((t, x) => t + x.teori, 0), s.beklemeler.length, 1e-6);
  assert.equal(k[0].alt, 1); assert.equal(k[11].ust, Infinity);
  // ilk kutu en kalabalık (geometrik dağılım hep azalır)
  assert.ok(k.every(x => x.sayi <= k[0].sayi));
  assert.deepEqual(beklemeKutulari([], 0), []);
});

console.log(`${sayac} kontrol geçti.`);

// index.html tek dosya ve kaynaklarla güncel mi (çift tıklayınca çalışsın diye)
{
  const { uret } = await import('./yap.mjs');
  const { readFileSync } = await import('node:fs');
  const h = readFileSync(new URL('index.html', import.meta.url), 'utf8');
  if (h !== uret()) throw new Error('index.html eski: node yap.mjs çalıştır');
  if (/<script[^>]+src=/.test(h) || /href="style\.css"/.test(h)) throw new Error('index.html ayrı dosya yüklüyor');
  console.log('index.html tek dosya ve güncel.');
}
