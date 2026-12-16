# 🥤 Şanslı Otomat

![Şanslı Otomat bilgisayarda](ekran.png)

![Şanslı Otomat telefonda](ekran-telefon.png)

Aklıma bu geldi: bugün Japonya'da "ikramiyeli otomat" konuşuluyordu. Oradaki bazı içecek otomatlarında para atınca ekranda dört rakam döner; hepsi aynı gelirse bir içecek bedava. Ben de merak ettim: bu şans gerçekte ne kadar, içecek bana kaça geliyor, uzun süre kaybedince "artık çıkar" diye beklemek doğru mu? Bunu hem oynatarak hem hesaplayarak gösteren bir araç yaptım.

## Ben nasıl kullanıyorum?

1. `index.html` dosyasına çift tıklıyorum; sayfa tarayıcıda açılıyor, sunucu gerekmiyor.
2. **Para at** düğmesine basıyorum. Rakamlar dönüyor, soldan sağa tek tek duruyor; hepsi aynı gelirse kazanıyorum. **10 kez**, **100 kez** ve **1.000 kez** düğmeleri beklemeden çok kez oynatıyor.
3. Sayaçlarda kaç kez para attığımı, kaç kez kazandığımı, ne kadar harcadığımı, içecek başına ne ödediğimi ve en uzun kayıp serimi görüyorum. Noktalar son çevirmeleri gösteriyor.
4. **Otomatın kuralı** kartında ne gelince kazandığımı (bütün rakamlar aynı, bütün rakamlar 7 ya da makinenin yazdığı "N'de 1" oranı), ekranda kaç rakam olduğunu ve içeceğin fiyatını seçiyorum. İstersem bedava çıkan içeceğin de bir daha çevirmesini açıyorum.
5. Sağ üstte kazanma şansımı, içeceğin bana ortalama kaça geldiğini ve yarı yarıya şans için kaç kez para atmam gerektiğini görüyorum.
6. **Kaç kez para atmalıyım?** kartında kaydırıcıyı oynatıyorum: o kadar para atınca en az bir kez kazanma şansım ne, bana kaça mal olur.
7. **Bu kadar kaybettim, artık çıkar mı?** kartında uzun kayıp serilerinden sonra şansın değişip değişmediğini benzetimle görüyorum.
8. Ayarlarım ve sayaçlarım sadece bu tarayıcıda saklanıyor.

## Ben içeride ne yaptım?

- **Tek dosya:** `index.html` her şeyin içine gömülü olduğu tek bir dosya, çift tıklayınca açılsın diye (tarayıcılar dosyadan açılan sayfada ayrı JavaScript modül dosyasını yüklemiyor). Sayfanın iskeleti `sayfa.html`'de, stiller `style.css`'te, kod `core.mjs` ve `app.mjs`'te; `node yap.mjs` bunları birleştirip `index.html`'i üretiyor. Kaynaklardan birini değiştirirsem `node yap.mjs`'i yeniden çalıştırıyorum.
- `core.mjs` bütün hesabı ve benzetimi yapıyor, `app.mjs` sadece ekranı çiziyor.
- **Kazanma şansı:** 4 haneli ekranda 0000'dan 9999'a 10.000 sayı var; bunların 10'unda bütün rakamlar aynı. Şans 10.000'de 10, yani 1.000'de 1. "Bütün rakamlar 7" kuralında 10.000'de 1.
- **Gerçek indirim:** bedava içecek bir daha çevirmiyorsa bir para atışta ortalama 1 + p içecek alırım. İçecek başına ödediğim fiyat / (1 + p) olur; indirim p / (1 + p). Bedava içecek de çeviriyorsa ortalama 1 + p + p² + … = 1 / (1 − p) içecek alırım; indirim tam p.
- **Kaç kez:** n kez para atınca en az bir kez kazanma şansı 1 − (1 − p)ⁿ. Belli bir şansa ulaşmak için gereken en az n'yi logaritmayla bulup kayan nokta yuvarlamasına karşı sınırı ayrıca denetliyorum.
- **Benzetim:** tohumlu bir rastgele sayı üreticisiyle 100.000 ile 2.000.000 arasında çevirme yapıyorum. Her çevirmede o ana kadar üst üste kaç kez kaybettiğimi tutuyorum. Böylece "1/p kez" ve "3/p kez" üst üste kaybettikten sonraki ilk denemede kazanma oranını ayrıca ölçüyorum.
- **Bekleme dağılımı:** iki kazanç arasında kaç kez çevirdiğimi kutulara bölüp hesaptaki geometrik dağılımla yan yana çiziyorum.

## Ben neyi sınadım?

Ben `node test.mjs` komutunu çalıştırdım. **10 kontrol** geçti.

- **Şans:** 4 hanede "hepsi aynı" 1.000'de 1, 3 hanede 100'de 1, "7777" 10.000'de 1.
- **Hatalı ayarlar:** 7 haneli ekran, 1'de 1 ya da 2,5'te 1 oranı ve 0 lira fiyat reddediliyor.
- **İndirim:** 50'de 1 şansla 51 liralık içecek, bedava içecek çevirmezken tam 50 liraya geliyor. Zincirli indirim tam p, zincirsiz indirim p / (1 + p) ve hep daha küçük.
- **Kaç kez:** 1.000'de 1 şansla yarı yarıya şans için 693 kez para atmak gerekiyor (692'de %50'nin altında). 15 farklı şans ve hedef için bulduğum sayının gerçekten en küçük sayı olduğunu denetledim.
- **Rastgelelik:** aynı tohum aynı sayıları veriyor; 1.000 sayının ortalaması 0,5'e yakın.
- **Ekran:** 9.000 çevirmede ekrandaki rakamlar ile "kazandım" sonucu hep tutarlı.
- **Benzetim teoriyle uyuşuyor:** 20'de 1 şansla 200.000 para atışta içecek/para oranı hem zincirli hem zincirsiz hesaba çok yakın. 4 hanede 400.000 çevirmede kazanma oranı 1.000'de 1'e yakın.
- **Kumarbaz yanılgısı:** 300.000 çevirmede 20 ve 60 kez üst üste kaybettikten sonraki kazanma oranı da %5 çevresinde.
- **Bekleme kutuları:** sayılar toplamı kazanç sayısına, hesaptaki değerlerin toplamı da aynı sayıya eşit; ilk kutu hep en kalabalık.

Ben uygulamayı tarayıcıda da açtım:

- Para atınca rakamlar dönüyor ve bu sırada düğmeler kilitleniyor; sonra sayaçlar güncelleniyor.
- 1.000 kez düğmesiyle 1.000'de 1 şansta hiç kazanamadığım bir deneme oldu. Sayfa "Şu an 1.001 kez üst üste kaybettim. Bir sonraki para atışta şansım yine %0,10" yazdı.
- "20'de 1" oranını seçince 20 ve 60 kez üst üste kayıptan sonraki oranlar %5,1 ve %5,0 çıktı.
- 5 haneli "77777" kuralında kazanç çok seyrek olduğu için son satır az denemeye dayanıyor; sayfa bunu ayrıca söylüyor.
- 1'de 1 oranı yazınca uyarı çıktı ve düğmeler kilitlendi.
- Dosyaya çift tıklar gibi `file://` adresiyle açıp ekran görüntüsü aldım; çalışıyor.
- 375 piksellik bir çerçevede, 5 haneli ekranla bile hiçbir şey yana taşmıyor.

Denerken bulduklarım:

- **Türkçe ek:** "24,98 ₺'ye geliyor" gibi ekler "lira" diye okununca yanlış çıkıyordu; cümleyi eksiz kurdum.
- **Üst üste yazı:** şans eğrisinde "%100" ve "%90" etiketleri birbirine biniyordu; %100 etiketini kaldırdım.
- **Açıklama:** bekleme grafiğinin altındaki ilk açıklamam kafa karıştırıcıydı; "kısa beklemeler daha sık, ama ortalama yine 1/p" diye yeniden yazdım.

Benim sınırlarım var:

- Gerçek makinelerin içinde rakamlar dürüstçe dönmeyebilir; kazanma oranı makinenin ayarıyla belirlenebilir. O zaman makinenin söylediği oranı yazmak gerekir; bilinmiyorsa hesap da bilinemez.
- Bedava içeceğin değerini tam fiyatla sayıyorum; o içeceği istemiyorsam benim için değeri daha az.
- Bu bir oyun ve hesap; gerçek para harcatmaz.

## Ben bunları nereden öğrendim?

- Bağımsız denemeler, "en az bir kez" olasılığı ve geometrik dağılım: olasılık ders kitaplarının temel konuları.
- Kumarbaz yanılgısı (gambler's fallacy): bağımsız denemelerde geçmiş sonuçların gelecek denemenin şansını değiştirmediği halde değiştirdiğini sanmak.
- Tohumlu rastgele sayı üreticisi: küçük, hızlı ve yaygın kullanılan "mulberry32" yöntemi.
- Japonya'daki ikramiyeli otomatlar: ekranda rakamlar dönen, hepsi aynı gelince bir içecek daha veren makineler.

## Ben bugünün kaynaklarına nasıl baktım?

Ben 16 Aralık 2026 saat 13.10 Türkiye vaktinde [Trends24 dünya listesine](https://trends24.in/) baktım. İlk sırada bir kriket oyuncu açık artırmasının etiketi vardı. On altıncı sırada Japonca "当たり付き自販機" (ikramiyeli otomat) vardı. Benim fikrim buradan çıktı. Bu liste üçüncü taraf bir anlık görünümdür; bütün günün kesin en çok konuşulan konusu demem.

Ben aynı anda [GitHub Trending günlük listesine](https://github.com/trending?since=daily) baktım. Gördüğüm 11 repo arasında ilk sıradaki repo "bugün 1.685 yıldız" almıştı. Projeme zorla eklemedim. Bu liste bütün GitHub'ın kesin sıralaması değildir.

Ben [Reddit r/popular Top/Today listesine](https://www.reddit.com/r/popular/top/?t=day) de bakmak istedim ama ulaşamadım. 13.10'da denedim; Reddit isteğimi 403 hatasıyla geri çevirdi. Bu yüzden bugün Reddit'in ilk sırasını yazamıyorum.

Ben bu projeyi MIT lisansı ile paylaşıyorum.
