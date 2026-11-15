"use strict"; // Hatalı değişken kullanımını engelleyen katı mod

// HTML BÖLÜMLERİNİ SEÇME 
const girisBolumu = document.getElementById("giris-bolumu"); // Giriş ekranı
const anaPanel = document.getElementById("ana-panel"); // Ana menü ekranı
const oyunBolumu = document.getElementById("oyun-bolumu"); // Karar oyunu ekranı
const sonucBolumu = document.getElementById("sonuc-bolumu"); // Oyun sonu tablo ekranı
const kontrolBolumu = document.getElementById("kontrol-bolumu"); // Risk aracı ekranı
const rehberBolumu = document.getElementById("rehber-bolumu"); // Rehber ekranı

// UYGULAMA DURUM DEĞİŞKENLERİ 
let aktifKullanici = null; // Giriş yapan kullanıcının bilgilerini tutar
let soruSirasi = 0; // Oyunda kaçıncı soruda olduğumuzu tutar
let puan = 0; // Kullanıcının topladığı puanı tutar
let dusulenTuzaklar = []; // Yanlış bilinen soruların tuzak işaretlerini kaydeder

//  KARAR OYUNU SORULARI 
const POSTS = [
  { user: "saglikli.yasam.rehberi", category: "saglik", sign: "abartili", isFake: true,
    text: "ŞOK! Doktorlar bu yöntemi senden saklıyor: 3 günde tüm hastalıklardan kurtul! Paylaşmadan geçme!",
    explanation: "Abartılı dil, hiçbir kaynak yok ve 'paylaşmadan geçme' diyerek acele ettiriyor. Hiçbir yöntem her hastalığı 3 günde iyileştirmez." },
  { user: "sehir_belediyesi_resmi", category: "duyuru", sign: null, isFake: false,
    text: "Cumartesi günü parklarda ücretsiz fidan dağıtımı yapılacak. Saat ve adres bilgisi belediyemizin web sitesinde yayımlandı.",
    explanation: "Duyuru resmi bir hesaptan geliyor, sakin bir dille yazılmış ve kontrol edilebilir bir kaynağa yönlendiriyor." },
  { user: "kargo.takip.bilgi", category: "dolandiricilik", sign: "acele", isFake: true,
    text: "Kargonuz teslim edilemedi! 24 saat içinde linke tıklayıp 15 TL ödeme yapmazsanız paketiniz iade edilecek.",
    explanation: "Süre baskısı ve bir linke ödeme yaptırma isteği dolandırıcılık mesajlarının klasik işaretidir. Kargo bilgisini firmanın kendi uygulamasından kontrol et." },
  { user: "universite_ogrenci_isleri", category: "duyuru", sign: null, isFake: false,
    text: "Güz dönemi kayıt takvimi yayımlandı. Tarihlere öğrenci işleri sayfasındaki duyurular bölümünden ulaşabilirsiniz.",
    explanation: "Kaynak belli, dil sade ve bilgi başka bir yerden doğrulanabilir. Güvenilir bir duyurunun tipik özelliği bu." },
  { user: "son.dakika.haber.hatti", category: "gundem", sign: "kaynak", isFake: true,
    text: "SON DAKİKA: Yarın tüm internet 1 hafta kapatılacak! Herkese ilet, hazırlıklı ol!",
    explanation: "Kaynak yok, panik yaratıyor ve 'herkese ilet' diyerek yayılmasını istiyor. Bu kadar büyük bir haber birçok resmi kaynakta olurdu." },
  { user: "okul_kutuphanesi", category: "duyuru", sign: null, isFake: false,
    text: "Sınav haftası boyunca kütüphanemiz 22.00'ye kadar açık kalacak. Duyuru okul panosunda da asılıdır.",
    explanation: "Basit, abartısız ve birden fazla yerden teyit edilebilen bir duyuru. Sahte haberler genelde bu kadar sıradan olmaz." },
  { user: "gundem_gorsel_arsivi", category: "gundem", sign: "gorsel", isFake: true,
    text: "Bu fotoğraf dün yaşanan sel felaketini gösteriyor!!! Herkes görsün!!!",
    explanation: "Yer ve saat bilgisi yok. Eski fotoğraflar sık sık yeni bir olay gibi paylaşılır. Görseli görsel aramayla kontrol edebilirsin." },
  { user: "indirim_firsati_2026", category: "dolandiricilik", sign: "bilgi", isFake: true,
    text: "Ünlü markanın tüm ürünlerinde yüzde 90 indirim! İlk 100 kişi için formu doldur, kart bilgilerini gir.",
    explanation: "Gerçek olamayacak kadar iyi teklif, sınırlı kontenjan ve kart bilgisi isteği. Bu üçü birlikte görünürse neredeyse kesin dolandırıcılıktır." },
  { user: "spor_kulubu_resmi", category: "duyuru", sign: null, isFake: false,
    text: "Hafta sonu antrenmanımız yağış nedeniyle Pazar gününe ertelendi. Güncel saat kulüp sayfasında yayımlandı.",
    explanation: "Sade bir dille yazılmış sıradan bir değişiklik duyurusu ve kontrol edilebilir bir kaynağa yönlendiriyor." },
  { user: "burs.firsati.hizli", category: "dolandiricilik", sign: "bilgi", isFake: true,
    text: "Tüm öğrencilere 5.000 TL burs! Başvurmak için kimlik numaranı ve banka şifreni bu forma yaz.",
    explanation: "Hiçbir gerçek kurum burs başvurusu için banka şifresi istemez. Şifre veya kimlik bilgisi isteyen her mesaj bir dolandırıcılık işaretidir." },
  { user: "yurt_yonetimi", category: "duyuru", sign: null, isFake: false,
    text: "Bu akşam 23.00-01.00 arasında bakım çalışması nedeniyle su kesintisi olacak. Duyuru giriş panosunda da asılıdır.",
    explanation: "Zaman ve neden net, dil sakin, duyuru birden fazla yerden doğrulanabiliyor." },
  { user: "hava.durumu.bilgi", category: "gundem", sign: null, isFake: false,
    text: "Yarın şehrimizde yer yer sağanak yağış bekleniyor. Ayrıntılar meteoroloji biriminin resmi sayfasında.",
    explanation: "Abartı yok, panik yaratmıyor ve ayrıntıyı resmi bir kaynaktan kontrol etmeni öneriyor." },
  { user: "doga.sifa.dukkani", category: "saglik", sign: "kaynak", isFake: true,
    text: "Bu bitki çayını içen herkes tansiyon ilacını bırakabiliyor! Araştırmayı yapan kişi kim mi? Bunu söyleyemem.",
    explanation: "İddia büyük ama kaynağı gizli. İlaç bırakmayı öneren bir paylaşım, doktora sorulmadan kesinlikle ciddiye alınmamalı." },
  { user: "ilk.yardim.dernegi", category: "saglik", sign: null, isFake: false,
    text: "Yaz aylarında bol su içmek ve öğle sıcağında güneşe çıkmamak sıcak çarpmasına karşı önerilir. Kaynak: Sağlık Bakanlığı sayfası.",
    explanation: "Genel, abartısız ve kaynağı açıkça belirtilmiş bir sağlık önerisi." },
  { user: "cekilis.hediye.hatti", category: "dolandiricilik", sign: "acele", isFake: true,
    text: "Telefon kazandınız! Ödülü almak için ŞİMDİ bu numarayı arayın, sadece bugün geçerli!",
    explanation: "'Kazandınız' deyip acele ettirmek, kişiyi düşünmeden harekete geçirmeye çalışan klasik bir dolandırıcılık yöntemidir." },
  { user: "haber.ajansi.kopya", category: "gundem", sign: "abartili", isFake: true,
    text: "İNANILMAZ! Bilim insanları açıkladı: yarın dünya 3 gün karanlıkta kalacak, kimse bunu duymanızı istemiyor!",
    explanation: "'Kimse duymanızı istemiyor' kalıbı komplo duygusu yaratır. Böyle bir olay dünyadaki tüm bilim kurumlarınca duyurulurdu." },
  { user: "sinav.merkezi.duyuru", category: "duyuru", sign: null, isFake: false,
    text: "Sınav giriş belgeleri yayımlandı. Belgene yalnızca başvuru yaptığın resmi sistemden ulaşabilirsin.",
    explanation: "Resmi sisteme yönlendiriyor, kişisel bilgi istemiyor ve acele ettirmiyor." },
  { user: "ucuz.telefon.firsat", category: "dolandiricilik", sign: "gorsel", isFake: true,
    text: "Son 3 adet! Fotoğraftaki telefon sadece 999 TL. Ödemeyi şimdi IBAN'a yap, kargo yarın gelsin.",
    explanation: "Ürün fotoğrafı internetten alınmış olabilir, fiyat gerçek dışı ve ödeme tanımadığın bir IBAN'a isteniyor." }
];

const tuzakIsimleri = {
  abartili: "Abartılı / Sansasyonel Başlık",
  acele: "Aciliyet ve Süre Baskısı",
  kaynak: "Kaynak Eksikliği",
  gorsel: "Bağlamından Kopuk / Eski Görsel",
  bilgi: "Kişisel Bilgi / Kart Talebi (Oltalama)",
  guvenilir: "Doğru Haberi Sahte Sanma"
};

//  EKRAN DEĞİŞTİRME FONKSİYONU (Parametre alır ve return döner)
const ekranAc = (acilecekBolum) => {
  if (!acilecekBolum) {
    return false;
  }

  girisBolumu.hidden = true;
  anaPanel.hidden = true;
  oyunBolumu.hidden = true;
  sonucBolumu.hidden = true;
  kontrolBolumu.hidden = true;
  rehberBolumu.hidden = true;

  acilecekBolum.hidden = false;
  return true;
};

// GİRİŞ KONTROLÜ YAPAN FONKSİYON
const korumaliEkranAc = (hedefBolum) => {
  if (aktifKullanici === null) {
    alert("Bu bölüme girmek için önce giriş yapmalısınız!");
    ekranAc(girisBolumu);
    return false;
  }
  return ekranAc(hedefBolum);
};

// PUANA GÖRE UNVAN HESAPLAYAN FONKSİYON
const unvanHesapla = (toplamPuan) => {
  if (typeof toplamPuan !== "number" || toplamPuan < 0) {
    return "Çaylak";
  }

  if (toplamPuan >= 140) {
    return "Gerçek Avcı"; // 140 - 180 arası puan
  } else if (toplamPuan >= 80) {
    return "Dedektif"; // 80 - 130 arası puan
  } else {
    return "Çaylak"; // 80 altı puan
  }
};

// NAVİGASYON BUTONLARINA TIKLAMA OLAYLARI
document.getElementById("nav-ana-buton").addEventListener("click", () => ekranAc(anaPanel));
document.getElementById("nav-rehber-buton").addEventListener("click", () => ekranAc(rehberBolumu));
document.getElementById("giris-ac-butonu").addEventListener("click", () => ekranAc(girisBolumu));
document.getElementById("giris-iptal-butonu").addEventListener("click", () => ekranAc(anaPanel));
document.getElementById("rehbere-git-butonu").addEventListener("click", () => ekranAc(rehberBolumu));
document.getElementById("araci-ac-butonu").addEventListener("click", () => korumaliEkranAc(kontrolBolumu));

document.getElementById("oyuna-basla-butonu").addEventListener("click", () => {
  if (korumaliEkranAc(oyunBolumu)) {
    oyunuBaslat();
  }
});

// Tüm "Ana Menüye Dön" butonlarına döngü ile tıklama özelliği ekler
const donusButonlari = document.querySelectorAll(".ana-menuye-don");
for (let i = 0; i < donusButonlari.length; i++) {
  donusButonlari[i].addEventListener("click", () => ekranAc(anaPanel));
}

//GİRİŞ VE ÇIKIŞ İŞLEMLERİ 
document.getElementById("giris-formu").addEventListener("submit", (olay) => {
  olay.preventDefault();

  const isim = document.getElementById("kullanici-adi").value.trim();
  const email = document.getElementById("kullanici-email").value.trim();
  const yas = Number(document.getElementById("kullanici-yas").value);

  try {
    if (isim.length < 3) {
      throw new Error("Kullanıcı adı en az 3 karakter olmalıdır!");
    }
    if (!email.includes("@") || !email.includes(".")) {
      throw new Error("Lütfen geçerli bir e-posta adresi giriniz!");
    }
    if (Number.isNaN(yas) || yas < 15 || yas > 99) {
      throw new Error("Yaşınız 15 ile 99 arasında olmalıdır!");
    }

    aktifKullanici = { ad: isim, eposta: email, yas: yas };
    document.getElementById("kullanici-durumu").textContent = "Hoş Geldin, " + isim + " ";
    document.getElementById("giris-ac-butonu").hidden = true;
    document.getElementById("cikis-butonu").hidden = false;
    document.getElementById("hata-mesaji").textContent = "";

    ekranAc(anaPanel);
  } catch (hata) {
    document.getElementById("hata-mesaji").textContent = "Hata: " + hata.message;
  }
});

document.getElementById("cikis-butonu").addEventListener("click", () => {
  aktifKullanici = null;
  document.getElementById("kullanici-durumu").textContent = "Misafir Kullanıcı ";
  document.getElementById("giris-ac-butonu").hidden = false;
  document.getElementById("cikis-butonu").hidden = true;
  document.getElementById("giris-formu").reset();
  ekranAc(anaPanel);
});

//KARAR OYUNU FONKSİYONLARI
const oyunuBaslat = () => {
  soruSirasi = 0; // İlk soruya dön
  puan = 0; // Puanı sıfırla
  dusulenTuzaklar = []; // Hata listesini temizle
  soruyuGoster(); // İlk soruyu ekrana yaz
};

const soruyuGoster = () => {
  const suAnkiGonderi = POSTS[soruSirasi]; // POSTS dizisinden sıradaki gönderiyi al
  document.getElementById("oyun-bilgi").textContent =
    "Soru: " + (soruSirasi + 1) + " / " + POSTS.length + " | Kategori: " + suAnkiGonderi.category.toUpperCase() + " | Puan: " + puan;
  document.getElementById("kart-hesap").textContent = "@" + suAnkiGonderi.user;
  document.getElementById("kart-metin").textContent = suAnkiGonderi.text;

  document.getElementById("geri-bildirim-kutusu").hidden = true;
  document.getElementById("cevap-dogru-butonu").disabled = false;
  document.getElementById("cevap-sahte-butonu").disabled = false;
};

// Kullanıcının seçimini kontrol eder (kullaniciSahteDediMi -> Doğru butonu: false, Sahte butonu: true)
const cevabiKontrolEt = (kullaniciSahteDediMi) => {
  const suAnkiGonderi = POSTS[soruSirasi];
  document.getElementById("cevap-dogru-butonu").disabled = true;
  document.getElementById("cevap-sahte-butonu").disabled = true;

  if (kullaniciSahteDediMi === suAnkiGonderi.isFake) {
    puan += 10; 
    document.getElementById("geri-bildirim-baslik").textContent = "TEBRİKLER! Doğru Tespit (+10 Puan)";
  } else {
    const tuzakKodu = suAnkiGonderi.sign || "guvenilir";
    dusulenTuzaklar.push(tuzakIsimleri[tuzakKodu]);
    document.getElementById("geri-bildirim-baslik").textContent = "YANLIŞ! Tuzağa Düştün (0 Puan)";
  }

  document.getElementById("geri-bildirim-aciklama").textContent = suAnkiGonderi.explanation;
  document.getElementById("geri-bildirim-kutusu").hidden = false;
};

document.getElementById("cevap-dogru-butonu").addEventListener("click", () => cevabiKontrolEt(false));
document.getElementById("cevap-sahte-butonu").addEventListener("click", () => cevabiKontrolEt(true));

document.getElementById("sonraki-soru-butonu").addEventListener("click", () => {
  soruSirasi++;
  if (soruSirasi < POSTS.length) {
    soruyuGoster();
  } else {
    oyunuBitir();
  }
});

// En sık düşülen tuzağı döngü ile bulan yardımcı fonksiyon
const enCokDusulenTuzagiBul = (tuzakListesi) => {
  if (tuzakListesi.length === 0) {
    return "Hiçbir tuzağa düşmedin!";
  }

  const sayac = {};
  let enCokTuzak = tuzakListesi[0];
  let enYuksekSayi = 0;

  for (let i = 0; i < tuzakListesi.length; i++) {
    const ad = tuzakListesi[i];
    sayac[ad] = (sayac[ad] || 0) + 1;

    if (sayac[ad] > enYuksekSayi) {
      enYuksekSayi = sayac[ad];
      enCokTuzak = ad;
    }
  }

  return enCokTuzak + " (" + enYuksekSayi + " hata)";
};

const oyunuBitir = () => {
  const kazanilanUnvan = unvanHesapla(puan);
  const enCokTuzak = enCokDusulenTuzagiBul(dusulenTuzaklar);

  document.getElementById("sonuc-puan").textContent = puan + " / " + (POSTS.length * 10);
  document.getElementById("sonuc-unvan").textContent = kazanilanUnvan;
  document.getElementById("sonuc-tuzak").textContent = enCokTuzak;
  ekranAc(sonucBolumu);
};

document.getElementById("tekrar-oyna-butonu").addEventListener("click", () => {
  ekranAc(oyunBolumu);
  oyunuBaslat();
});

// RİSK KONTROL ARACI HESAPLAMA (Ağırlıklı Puan Sistemi)
document.getElementById("risk-formu").addEventListener("submit", (olay) => {
  olay.preventDefault();
  const kutular = document.querySelectorAll(".risk-kutusu"); // 7 onay kutusunu seç
  let toplamRiskPuani = 0; // İşaretlenen maddelerin puan toplamı
  let isaretliSayisi = 0; // Kaç kutu işaretlendiğini sayar

  for (let i = 0; i < kutular.length; i++) {
    if (kutular[i].checked) {
      toplamRiskPuani += Number(kutular[i].value);
      isaretliSayisi++;
    }
  }

  let seviye = "";
  let oneri = "";

  switch (true) {
    case (toplamRiskPuani <= 20):
      seviye = "DÜŞÜK RİSK - Risk Puanı: " + toplamRiskPuani + " / 100 (" + isaretliSayisi + " İşaret)";
      oneri = "Belirgin bir tehlike görünmüyor ama yine de resmi kaynaklara göz atabilirsin.";
      break;
    case (toplamRiskPuani <= 50):
      seviye = "ORTA RİSK - Risk Puanı: " + toplamRiskPuani + " / 100 (" + isaretliSayisi + " İşaret)";
      oneri = "Dikkatli ol! Bu haber yanıltıcı olabilir, doğrulamadan paylaşma.";
      break;
    default:
      seviye = "YÜKSEK RİSK - Risk Puanı: " + toplamRiskPuani + " / 100 (" + isaretliSayisi + " İşaret)";
      oneri = "TEHLİKE! Büyük ihtimalle sahte haber veya dolandırıcılık girişimi. Kesinlikle tıklama ve paylaşma!";
      break;
  }

  document.getElementById("risk-seviyesi").textContent = seviye;
  document.getElementById("risk-onerisi").textContent = oneri;
  document.getElementById("risk-sonuc-kutusu").hidden = false;
});

document.getElementById("risk-temizle-butonu").addEventListener("click", () => {
  document.getElementById("risk-sonuc-kutusu").hidden = true;
});

// Mit/Gerçek kartlarını açıp kapatma döngüsü
const mitButonlari = document.querySelectorAll(".mit-buton");
for (let i = 0; i < mitButonlari.length; i++) {
  mitButonlari[i].addEventListener("click", (olay) => {
    const hedefId = olay.target.getAttribute("data-hedef");
    const cevapYazisi = document.getElementById(hedefId);
    cevapYazisi.hidden = !cevapYazisi.hidden;
  });
}