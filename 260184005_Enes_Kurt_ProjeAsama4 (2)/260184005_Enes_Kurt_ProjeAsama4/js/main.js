"use strict"; // Hatalı değişken kullanımını engelleyen katı mod

// HTML BÖLÜMLERİNİ SEÇME
const girisBolumu = document.getElementById("giris-bolumu"); // Giriş ekranı
const anaPanel = document.getElementById("ana-panel"); // Ana menü ekranı
const oyunBolumu = document.getElementById("oyun-bolumu"); // Karar oyunu ekranı
const sonucBolumu = document.getElementById("sonuc-bolumu"); // Oyun sonu tablo ekranı
const kontrolBolumu = document.getElementById("kontrol-bolumu"); // Risk aracı ekranı
const rehberBolumu = document.getElementById("rehber-bolumu"); // Rehber ekranı

// LOCALSTORAGE ANAHTARLARI VE HATA/NULL KORUMALI YARDIMCI FONKSİYONLAR
const DEPO = {
  kullanici: "sahteHaber_aktifKullanici",
  gecmis: "sahteHaber_oyunGecmisi"
};

const veriOku = (anahtar, varsayilan) => {
  try {
    const ham = localStorage.getItem(anahtar);
    if (ham === null) {
      return varsayilan; // Anahtar yoksa güvenli varsayılan değer döner
    }
    const veri = JSON.parse(ham);
    return veri === null ? varsayilan : veri;
  } catch (hata) {
    return varsayilan; // Bozuk JSON varsa uygulama patlamaz
  }
};

const veriKaydet = (anahtar, deger) => {
  try {
    localStorage.setItem(anahtar, JSON.stringify(deger));
  } catch (hata) {
    console.warn("Veri kaydedilemedi:", hata);
  }
};

// UYGULAMA DURUM DEĞİŞKENLERİ (Sayfa açılışında localStorage'dan yüklenir)
let aktifKullanici = veriOku(DEPO.kullanici, null); // Giriş yapan kullanıcı bilgileri
let oyunGecmisi = veriOku(DEPO.gecmis, []); // Tamamlanan oyun skorları dizisi
let soruSirasi = 0; // Oyunda kaçıncı soruda olduğumuzu tutar
let puan = 0; // Kullanıcının topladığı puanı tutar
let dusulenTuzaklar = []; // Yanlış bilinen soruların tuzak işaretlerini kaydeder

// FORM DOĞRULAMA DESENLERİ (RegExp)
const kullaniciDeseni = /^[A-Za-zÇĞİÖŞÜçğıöşü0-9_]{3,15}$/; // 3-15 karakter, harf/rakam/alt çizgi
const epostaDeseni = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/; // abc@gmail.com biçimi

// Şifre kuralları: en az 8 karakter, büyük harf, küçük harf ve rakam
const sifreKontrol = (sifre) => {
  const uzunlukKontrol = sifre.length >= 8;
  const buyukHarfKontrol = /[A-Z]/.test(sifre);
  const kucukHarfKontrol = /[a-z]/.test(sifre);
  const rakamKontrol = /\d/.test(sifre);
  return uzunlukKontrol && buyukHarfKontrol && kucukHarfKontrol && rakamKontrol;
};

// Ekranın üstünde 3 saniye görünen başarı mesajını gösterir
const mesajGoster = (metin) => {
  const kutu = document.getElementById("genel-mesaj");
  kutu.textContent = metin;
  setTimeout(() => { kutu.textContent = ""; }, 3000);
};

// Üst çubuktaki oturum bilgisini DOM ile senkronize eder
const kullaniciArayuzunuGuncelle = () => {
  const durumYazisi = document.getElementById("kullanici-durumu");
  const girisAcButonu = document.getElementById("giris-ac-butonu");
  const cikisButonu = document.getElementById("cikis-butonu");

  if (aktifKullanici && aktifKullanici.ad) {
    durumYazisi.textContent = "Hoş Geldin, " + aktifKullanici.ad;
    girisAcButonu.hidden = true;
    cikisButonu.hidden = false;
  } else {
    durumYazisi.textContent = "Misafir Kullanıcı";
    girisAcButonu.hidden = false;
    cikisButonu.hidden = true;
  }
};

// KARAR OYUNU SORULARI (18 gerçekçi sosyal medya, SMS ve resmi duyuru örneği)
const POSTS = [
  { user: "ptt.kargo.teslimat", category: "dolandiricilik", sign: "acele", isFake: true,
    text: "PTT Kargo: Adres bilginiz eksik olduğu için gönderiniz şubede bekletiliyor. Teslimat için 12,50 TL güncelleme ücretini ptt-teslimat-bilgi.xyz üzerinden ödeyin.",
    explanation: "Resmi olmayan (.xyz) alan adı ve küçük bir ücret bahanesiyle kart bilgisi istemek klasik oltalama yöntemidir." },
  { user: "ibbtrafik_resmi", category: "duyuru", sign: null, isFake: false,
    text: "Bakım çalışması nedeniyle 15 Temmuz Şehitler Köprüsü Anadolu-Avrupa yönünde 23.00–05.00 saatleri arasında iki şerit trafiğe kapalı olacaktır.",
    explanation: "Saat ve güzergah net, dil abartısız ve paylaşım resmi bir kurum hesabından yapılmış." },
  { user: "edevlet.destek.2026", category: "dolandiricilik", sign: "bilgi", isFake: true,
    text: "2026 yılı Sosyal Yardım ve Öğrenci Destek Ödemeniz onaylandı. IBAN ve şifre doğrulaması için 1 saat içinde linke giriş yapın.",
    explanation: "Resmi kurumlar sosyal medya/SMS linkiyle şifre istemez; başvurular sadece turkiye.gov.tr adresinden yapılır." },
  { user: "osym_resmi", category: "duyuru", sign: null, isFake: false,
    text: "2026-YKS yerleştirme sonuçları sonuc.osym.gov.tr adresi üzerinden adayların erişimine açılmıştır.",
    explanation: "Doğru resmi uzantı (.gov.tr) kullanılmış, kişisel bilgi istenmiyor ve sade bir duyuru dili var." },
  { user: "dogal.yasam.notlari", category: "saglik", sign: "abartili", isFake: true,
    text: "Gece yatmadan önce 1 kaşık limonlu zeytinyağı içmek damar tıkanıklığını tamamen açıyor! İlaç şirketleri bu bilgiyi gizli tutuyor, kaydetmeyi unutmayın.",
    explanation: "Bilimsel kaynak yok ve komplo dili kullanılmış. Hiçbir karışım damar tıkanıklığını tek başına tedavi etmez." },
  { user: "afadbaskanlik", category: "gundem", sign: null, isFake: false,
    text: "Bugün saat 14.22'de Marmara Denizi açıklarında 3.8 büyüklüğünde bir deprem meydana gelmiştir. An itibarıyla olumsuz bir ihbar bulunmamaktadır.",
    explanation: "Tarih, saat, konum ve büyüklük açıkça belirtilmiş; panik yaratmayan resmi bir bilgilendirme." },
  { user: "anlik.gundem.x", category: "gundem", sign: "kaynak", isFake: true,
    text: "Resmi Gazete'de yayımlandı: Pazartesi gününden itibaren tüm sosyal medya hesaplarına girişte T.C. kimlik numarası zorunlu olacak!",
    explanation: "Resmi Gazete tarih veya karar sayısı paylaşılmamış. Büyük yasal değişiklikler güvenilir kaynaklarda yer alır." },
  { user: "market.kampanya.tr", category: "dolandiricilik", sign: "acele", isFake: true,
    text: "Büyük Zincir Market 50. yılına özel 2.500 TL hediye çeki dağıtıyor! Anketi doldurup WhatsApp'tan 5 kişiye gönderen herkes anında kazanıyor.",
    explanation: "'5 kişiye gönder' şartı tipik bir WhatsApp zincir dolandırıcılığıdır. Kampanyaları markanın kendi sitesinden kontrol edin." },
  { user: "iski_resmi", category: "duyuru", sign: null, isFake: false,
    text: "Arıza giderme çalışması sebebiyle Beşiktaş'ın bazı mahallelerinde saat 18.00'e kadar su verilemeyecektir. Etkilenen sokak listesi iski.istanbul adresindedir.",
    explanation: "Arıza nedeni ve süresi net olarak verilmiş, detaylı liste için kurumun kendi resmi sayfasına yönlendiriliyor." },
  { user: "istanbul.sokak.haber", category: "gundem", sign: "gorsel", isFake: true,
    text: "Az önce Kadıköy'de metro istasyonunu tamamen su bastı! Yetkililer yayın yasağı getirdi, işte içeriden ilk görüntüler!",
    explanation: "Eski veya başka bir şehre ait sel görüntüleri sık sık yeniymiş gibi paylaşılır; tersine görsel aramayla kontrol edin." },
  { user: "saglikbakanligi", category: "saglik", sign: null, isFake: false,
    text: "Mevsimsel grip aşısı, 65 yaş üstü ve kronik hastalığı bulunan vatandaşlarımız için aile sağlığı merkezlerinde ücretsiz uygulanmaya başlanmıştır.",
    explanation: "Bilgi sakin bir dille aktarılmış ve resmi sağlık kurumunun doğrulanabilir duyurusudur." },
  { user: "bilim.ve.uzay", category: "gundem", sign: "abartili", isFake: true,
    text: "NASA doğruladı: Bu gece saat 02.00'de güneş patlaması nedeniyle tüm Türkiye'de 48 saat elektrik ve internet kesintisi yaşanacak!",
    explanation: "Abartılı ve korku uyandıran iddia. Böyle bir olay hem NASA hem ulusal kurumlar tarafından resmi olarak açıklanırdı." },
  { user: "mgm_resmi", category: "gundem", sign: null, isFake: false,
    text: "Yarın Marmara ve Ege bölgelerinde yer yer kuvvetli sağanak yağış beklenmektedir. Güncel uyarıları mgm.gov.tr üzerinden takip edebilirsiniz.",
    explanation: "Kaynağı belli (.gov.tr), abartısız ve vatandaşların kolayca teyit edebileceği bir hava durumu uyarısı." },
  { user: "kripto.analiz.canli", category: "dolandiricilik", sign: "bilgi", isFake: true,
    text: "Canlı yayına özel! Aşağıdaki cüzdan adresine 1.000 TL değerinde coin gönderen herkese 2 katı anında geri iade ediliyor, son 15 dakika!",
    explanation: "Hiçbir güvenilir platform 'gönder, iki katını al' vaadi vermez. Süre baskısı kesin dolandırıcılık işaretidir." },
  { user: "universite_kutuphane", category: "duyuru", sign: null, isFake: false,
    text: "Final haftası boyunca merkez kütüphane 08.00–23.00 saatleri arasında açık olacaktır. Duyuru üniversite web sayfasında da yayımlanmıştır.",
    explanation: "Sade, somut ve birden fazla resmi kanaldan doğrulanabilen sıradan bir öğrenci duyurusu." },
  { user: "ucuz.bilet.firsat", category: "dolandiricilik", sign: "gorsel", isFake: true,
    text: "Son 4 bilet! Görseldeki Avrupa gidiş-dönüş uçak bileti sadece 750 TL. Ödemeyi şimdi IBAN'a gönderin, biletiniz WhatsApp'tan gelsin.",
    explanation: "Gerçek dışı fiyat ve kişisel IBAN'a ödeme talebi yüksek dolandırıcılık riski taşır." },
  { user: "belediye_kultur", category: "duyuru", sign: null, isFake: false,
    text: "Hafta sonu kültür merkezinde ücretsiz tiyatro gösterimi düzenlenecektir. Kayıt ve salon bilgisine belediyenin etkinlik takviminden ulaşabilirsiniz.",
    explanation: "Resmi etkinlik takvimine yönlendiren, kişisel şifre veya ödeme talep etmeyen güvenilir bir duyuru." },
  { user: "tahlil.yorum.hatti", category: "saglik", sign: "kaynak", isFake: true,
    text: "Bu bitki çayını günde 3 bardak içen herkes tansiyon ve şeker ilacını bırakabiliyor! Doktor adı mı? Şimdilik paylaşamıyorum.",
    explanation: "Kaynağı gizlenen ve ilaç bırakmayı öneren sağlık paylaşımları ciddi risk taşır; doktora danışılmalıdır." }
];

const tuzakIsimleri = {
  abartili: "Abartılı / Sansasyonel Başlık",
  acele: "Aciliyet ve Süre Baskısı",
  kaynak: "Kaynak Eksikliği",
  gorsel: "Bağlamından Kopuk / Eski Görsel",
  bilgi: "Kişisel Bilgi / Kart Talebi (Oltalama)",
  guvenilir: "Doğru Haberi Sahte Sanma"
};

// EKRAN DEĞİŞTİRME FONKSİYONU (Parametre alır ve return döner)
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
    Swal.fire({ icon: "warning", title: "Giriş gerekli", text: "Bu bölüme girmek için önce giriş yapmalısınız!" });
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

// Tek dinleyici ile tüm "Ana Menüye Dön" butonlarını yönetir (event delegation)
document.getElementById("ana-icerik").addEventListener("click", (olay) => {
  if (olay.target.classList.contains("ana-menuye-don")) {
    ekranAc(anaPanel);
  }
});

// Klavye olayı: giriş ekranı açıkken Esc tuşuna basınca ana menüye döner
document.addEventListener("keydown", (olay) => {
  if (olay.key === "Escape" && !girisBolumu.hidden) {
    ekranAc(anaPanel);
  }
});

// GİRİŞ VE ÇIKIŞ İŞLEMLERİ (localStorage ile kalıcı oturum)
document.getElementById("giris-formu").addEventListener("submit", (olay) => {
  olay.preventDefault();

  const isim = document.getElementById("kullanici-adi").value.trim();
  const email = document.getElementById("kullanici-email").value.trim().toLowerCase();
  const sifre = document.getElementById("kullanici-sifre").value; // şifrenin boşlukları silinmez
  const yas = Number(document.getElementById("kullanici-yas").value);

  try {
    if (!kullaniciDeseni.test(isim)) {
      throw new Error("Kullanıcı adı 3-15 karakter olmalı ve sadece harf, rakam, alt çizgi içermelidir!");
    }
    if (!epostaDeseni.test(email)) {
      throw new Error("E-posta formatı hatalı! Örnek: abc@gmail.com");
    }
    if (!sifreKontrol(sifre)) {
      throw new Error("Şifre en az 8 karakter olmalı, büyük harf, küçük harf ve rakam içermelidir!");
    }
    if (Number.isNaN(yas) || yas < 15 || yas > 99) {
      throw new Error("Yaşınız 15 ile 99 arasında olmalıdır!");
    }

    // Kullanıcı bilgisini şifre saklamadan localStorage'a kaydet
    aktifKullanici = { ad: isim, eposta: email, yas: yas };
    veriKaydet(DEPO.kullanici, aktifKullanici);
    kullaniciArayuzunuGuncelle();
    document.getElementById("hata-mesaji").textContent = "";

    Swal.fire({ icon: "success", title: "Giriş başarılı", text: "Hoş geldin " + isim + "!", timer: 2000, showConfirmButton: false });
    ekranAc(anaPanel);
  } catch (hata) {
    Swal.fire({ icon: "error", title: "Hatalı giriş", text: hata.message });
  }
});

document.getElementById("cikis-butonu").addEventListener("click", () => {
  Swal.fire({
    title: "Çıkış yapmak istiyor musun?",
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Evet, çık",
    cancelButtonText: "Vazgeç"
  }).then((sonuc) => {
    if (sonuc.isConfirmed) {
      aktifKullanici = null;
      localStorage.removeItem(DEPO.kullanici); // Oturum kaydını localStorage'dan sil
      kullaniciArayuzunuGuncelle();
      document.getElementById("giris-formu").reset();
      Swal.fire({ icon: "success", title: "Çıkış yapıldı", timer: 1500, showConfirmButton: false });
      ekranAc(anaPanel);
    }
  });
});

// OYUN GEÇMİŞİNİ EKRANA BASMA (localStorage -> DOM listeleme, silme, temizleme)
const oyunGecmisiniCiz = () => {
  const liste = document.getElementById("oyun-gecmisi-listesi");
  const bosYazi = document.getElementById("oyun-gecmisi-bos");
  const temizleButonu = document.getElementById("gecmis-temizle-butonu");

  liste.innerHTML = "";

  if (!Array.isArray(oyunGecmisi) || oyunGecmisi.length === 0) {
    bosYazi.hidden = false;
    temizleButonu.hidden = true;
    return;
  }

  bosYazi.hidden = true;
  temizleButonu.hidden = false;

  for (let i = 0; i < oyunGecmisi.length; i++) {
    const kayit = oyunGecmisi[i];

    const li = document.createElement("li");
    li.className = "kayit-karti";

    const solAlan = document.createElement("div");

    const ustMetin = document.createElement("p");
    ustMetin.className = "kayit-metin";
    ustMetin.textContent = kayit.kullanici + " — " + kayit.puan + " / " + kayit.toplamPuan + " Puan (" + kayit.unvan + ")";

    const altMetin = document.createElement("p");
    altMetin.className = "kayit-alt";
    altMetin.textContent = "Tuzak: " + kayit.enCokTuzak + " | Tarih: " + kayit.tarih;

    solAlan.append(ustMetin, altMetin);

    const silButonu = document.createElement("button");
    silButonu.type = "button";
    silButonu.className = "kucuk-buton sil-buton gecmis-sil-btn";
    silButonu.dataset.id = String(kayit.id);
    silButonu.textContent = "Sil";

    li.append(solAlan, silButonu);
    liste.appendChild(li);
  }
};

// Tek bir oyun kaydını siler (hem localStorage hem DOM güncellenir)
document.getElementById("oyun-gecmisi-listesi").addEventListener("click", (olay) => {
  if (olay.target.classList.contains("gecmis-sil-btn")) {
    const silinecekId = Number(olay.target.dataset.id);
    oyunGecmisi = oyunGecmisi.filter((kayit) => kayit.id !== silinecekId);
    veriKaydet(DEPO.gecmis, oyunGecmisi);
    oyunGecmisiniCiz();
    mesajGoster("Oyun kaydı silindi.");
  }
});

// Tüm oyun geçmişini temizler
document.getElementById("gecmis-temizle-butonu").addEventListener("click", () => {
  oyunGecmisi = [];
  veriKaydet(DEPO.gecmis, oyunGecmisi);
  oyunGecmisiniCiz();
  mesajGoster("Tüm oyun geçmişi temizlendi.");
});

// KARAR OYUNU FONKSİYONLARI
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

  document.getElementById("sosyal-kart").classList.remove("dogru-kart", "yanlis-kart");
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
    document.getElementById("sosyal-kart").classList.add("dogru-kart");
    document.getElementById("geri-bildirim-baslik").textContent = "TEBRİKLER! Doğru Tespit (+10 Puan)";
  } else {
    const tuzakKodu = suAnkiGonderi.sign || "guvenilir";
    dusulenTuzaklar.push(tuzakIsimleri[tuzakKodu]);
    document.getElementById("sosyal-kart").classList.add("yanlis-kart");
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
  const maksimumPuan = POSTS.length * 10;

  document.getElementById("sonuc-puan").textContent = puan + " / " + maksimumPuan;
  document.getElementById("sonuc-unvan").textContent = kazanilanUnvan;
  document.getElementById("sonuc-tuzak").textContent = enCokTuzak;

  // Yeni oyun sonucunu localStorage dizisinin başına ekle ve DOM'u güncelle
  oyunGecmisi.unshift({
    id: Date.now(),
    kullanici: aktifKullanici ? aktifKullanici.ad : "Misafir",
    puan: puan,
    toplamPuan: maksimumPuan,
    unvan: kazanilanUnvan,
    enCokTuzak: enCokTuzak,
    tarih: new Date().toLocaleDateString("tr-TR")
  });
  veriKaydet(DEPO.gecmis, oyunGecmisi);
  oyunGecmisiniCiz();

  Swal.fire({ title: kazanilanUnvan, text: "Toplam puanın: " + puan, icon: "info" });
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

// Mit/Gerçek kartlarının verisi
const MITLER = [
  { soru: "Aile grubunda çok paylaşılan her mesaj doğrudur.", etiket: "MİT", cevap: "Tanıdık kişiler de yanlış bilgiyi iyi niyetle iletebilir." },
  { soru: "Resmi kurum logosu taşıyan her görsel güvenilirdir.", etiket: "MİT", cevap: "Dolandırıcılar sahte burs ilanlarına kurum logosu kopyalar." },
  { soru: "Linke tıklamadan önce site uzantısını (.xyz vb.) kontrol etmek koruma sağlar.", etiket: "GERÇEK", cevap: "Oltalama siteleri sahte uzantılar kullanır." }
];

// Kartları createElement ile oluşturup listeye ekler
const mitListesi = document.getElementById("mit-listesi");
for (let i = 0; i < MITLER.length; i++) {
  const li = document.createElement("li");
  li.className = "modul-karti";

  const soru = document.createElement("p");
  soru.textContent = '"' + MITLER[i].soru + '"';

  const cevap = document.createElement("p");
  cevap.textContent = MITLER[i].etiket + ": " + MITLER[i].cevap;
  cevap.hidden = true;

  const dugme = document.createElement("button");
  dugme.type = "button";
  dugme.className = "mit-buton";
  dugme.textContent = "Kartı Çevir";

  li.append(soru, cevap, dugme);
  mitListesi.appendChild(li);
}

// Tek dinleyici ile tüm "Kartı Çevir" butonlarını yönetir (event delegation)
mitListesi.addEventListener("click", (olay) => {
  if (olay.target.classList.contains("mit-buton")) {
    const cevap = olay.target.previousElementSibling; // butonun hemen üstündeki cevap yazısı
    cevap.hidden = !cevap.hidden;
    olay.target.closest("li").classList.toggle("acik");
  }
});

// SAYFA İLK YÜKLENDİĞİNDE LOCALSTORAGE VERİLERİNİ ARAYÜZE AKTAR
kullaniciArayuzunuGuncelle();
oyunGecmisiniCiz();
