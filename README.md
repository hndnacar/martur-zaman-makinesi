# 🏭 Martur Fompak | Üretim Hattının Hafızası & Zaman Makinesi

> **Otomotiv Koltuk Üretim Hatları için Canlı 3D Sanal İkiz (Digital Twin), 48 Saatlik Darboğaz Zaman Makinesi ve Yönetim Karar Destek Platformu**

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.x-000000?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Three.js](https://img.shields.io/badge/3D_Sanal_İkiz-Three.js-049EF4?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Chart.js](https://img.shields.io/badge/Grafikler-Chart.js-FF6384)](https://www.chartjs.org/)
[![Çift Mod](https://img.shields.io/badge/Çalışma_Modu-Flask_%2B_Doğrudan_HTML-059669)](#kurulum-ve-çalıştırma)

---

## 📸 Projeden Ekran Görüntüleri

### 1. Canlı 3D Fabrika Sanal İkizi (Nominal Akış · `T+0 Saat`)
4 istasyonlu otomotiv koltuk üretim hattı, animasyonlu fabrika operatörleri, devriye gezen vardiya mühendisi, arka koridordaki otonom AGV aracı, aşamalı olarak dönüşen koltuklar (*metal iskelet → sarı sünger → kılıflı bitmiş koltuk*) ve canlı 3D tavan Andon panosu.

![Canlı 3D Sanal İkiz - Nominal Durum](docs/images/01-nominal-digital-twin.png)

### 2. Zaman Makinesi ile 24 Saat Sonrası Darboğaz Alarmı (`T+24 Saat`)
Zaman sürgüsü ileri sarıldığında (veya **▶ Oynat** butonuna basıldığında) `ST-03` istasyonu kırmızı alarma geçer, tavan Andon ekranı uyarır ve altta 3 farklı **Müdahale (What-If) Kartı** otomatik açılır.

![24 Saat Sonrası Darboğaz Alarmı ve Müdahale Kartları](docs/images/02-bottleneck-alarm-cards.png)

### 3. Yönetim Karar Merkezi Çekmecesi (Finansal Projeksiyon & 48s OEE Grafiği)
Üstteki **📊 Yönetim Merkezi** butonuna basıldığında açılan yan çekmece; 3D sanal ikizi kapatmadan 48 saatlik OEE tahmin grafiğini, yatırım geri dönüşünü (ROI), CO₂ kazanımını ve Senaryo Karşılaştırma Matrisini sunar.

![Yönetim Karar Merkezi - Finans ve 48s Grafik](docs/images/03-management-drawer-finance.png)

### 4. Karanlık Kontrol Odası Modu (`Dark Mode` · AI Korumada `+14.180 €`)
**Önleyici Servo Kalibrasyonu** seçildiğinde darboğaz kökünden çözülür, tüm istasyonlar yeşile döner ve `+14.180 €` net kazanç doğrulanır.

![Karanlık Kontrol Odası Modu - AI Korumada](docs/images/04-dark-control-room.png)

---

## 🎯 Amacımız Ne? (Bu Proje Neyi Çözer?)

Otomotiv yan sanayi (Tier-1) fabrikalarında üretim durduğunda veya kalite bozulduğunda kaybedilen her dakika binlerce Euro zarara ve otomobil üreticilerinin (OEM) kestiği ağır gecikme cezalarına yol açar.

**Martur Zaman Makinesi**, klasik "arıza olunca müdahale et" (reaktif) yaklaşımını değiştirip yöneticilere şunları sağlar:
1. **3D Sanal İkiz ile Canlı Görselleştirme:** Fabrikadaki makineleri, robotları, operatörleri, AGV'yi ve koltuk akışını tek ekranda canlı izleme.
2. **48 Saatlik Zaman Makinesi:** Sensör ve ortam verilerine (nem, sıcaklık, sipariş yükü) göre *yarın hangi istasyonun tıkacağını* bugünden görme.
3. **Risksiz Karar Testi (What-If):** Gerçek üretim hattına dokunmadan önce farklı çözüm senaryolarının (bakım mı, paralel hücre mi, hız artışı mı?) yaratacağı **gerçek € kazancını veya gizli zararı** test etme.
4. **Kurumsal Vardiya Hafızası:** Vardiya amirlerinin aklında kalan geçmiş arıza tecrübelerini dijital, aranabilir bir hafızaya dönüştürme.

---

## 📖 Ekrandaki Her Terim ve Buton Ne Anlama Geliyor? (Yazılımcılar & Sunum Yapanlar İçin Rehber)

> Bu bölüm, üretim/otomotiv mühendisliği alanına yabancı olan geliştiricilerin ve sunum yapacak kişilerin projedeki **her kavramı, sayıyı ve butonu** net bir şekilde anlaması için hazırlanmıştır.

### 1. OEM, JIS ve SLA (`OEM JIS SLA`) Ne Demek?
- **OEM (Original Equipment Manufacturer):** Martur Fompak'ın koltuk ürettiği ana otomobil markalarıdır *(örneğin Renault, Ford, Stellantis/Tofaş, Toyota, Dacia)*.
- **JIS (Just-In-Sequence / Tam Sıralı Teslimat):** Otomotiv sektörünün en kritik teslimat modelidir. Koltuklar OEM fabrikasına yalnızca "zamanında" değil, **otomobil üretim bandındaki araçların birebir sırasına göre** gönderilir.
  - *Örnek:* OEM bandında 1. araç siyah deri koltuklu, 2. araç gri kumaş koltukluysa, Martur Fompak'tan çıkan tırdaki koltuklar da milimetrik olarak o sırayla dizilir. **Tek bir koltuğun gecikmesi, otomobil fabrikasının tüm montaj bandını durdurabilir!**
- **SLA (Service Level Agreement / Hizmet Seviyesi Anlaşması):** Martur Fompak ile OEM arasındaki sözleşme taahhüdüdür *(örneğin 180 dakikalık sevkiyat penceresinde %99.5+ zamanında teslimat)*.
- **Ekrandaki `OEM JIS SLA %99.6` ne demek?** Üretilen koltukların `%99.6`'sının sözleşmeye uygun, sıfır gecikmeyle OEM bandına yetişeceği anlamına gelir. Bu oran `%85`'lere düşerse ciddi **OEM gecikme cezası** riski doğar.

### 2. Hat Verimliliği (`OEE`) Ne Demek ve Neye Göre Ölçülüyor?
- **OEE (Overall Equipment Effectiveness / Toplam Ekipman Etkinliği):** Dünyadaki tüm modern fabrikaların üretim hattı başarısını ölçtüğü temel skordur (`%0` – `%100`).
- **Standart Formülü:**
  $$\text{OEE} = \text{Kullanılabilirlik (Duruşsuzluk)} \times \text{Performans (Hedef Hız)} \times \text{Kalite (Hatasız Ürün Oranı)}$$
  - **Kullanılabilirlik:** Hat arıza yapmadan ne kadar süre çalıştı?
  - **Performans:** Hedeflenen çevrim süresinde (ör. 43 sn/koltuk) mi çalıştı yoksa yavaşladı mı?
  - **Kalite:** Çıkan koltukların yüzde kaçı kusursuz (hurdasız/rework'süz)?
- **Projede Neye Göre Değişiyor?**
  - Tüm istasyonlar normal çalışırken OEE **`%95.5`** seviyesindedir.
  - Zaman ileri sarılıp darboğaz başladığında (nem + yüksek sipariş yükü ile) çevrim süresi uzadığı ve kuyruk şiştiği için OEE kademeli olarak **`%76–%82`** bandına düşer.
  - **Önleyici Bakım** seçilirse OEE **`%95.4`** olarak korunur; **Hat Hızı +%10** zorlanırsa hız artsa bile *Kalite (Rework)* bozulduğu için OEE **`%81.8`**'e geriler.

### 3. Tahmini Kayıp ve Net Finansal Etki (`€`) Neye Göre Hesaplanıyor?
Simülasyon motoru (`services/simulation.py` ve `static/js/app.js`) şeffaf ve değiştirilebilir (What-If) finansal formüller kullanır:

| Metrik | Varsayılan Değer | Hesaplama Mantığı |
| :--- | :--- | :--- |
| **Kayıp Koltuk (`lost_units`)** | Senaryoya bağlı (0–165+) | Darboğaz şiddeti (`severity`) × Sipariş Yükü (`demand_load`) ile sevkiyata yetişemeyen koltuk adedi. |
| **Birim Koltuk Katkı Payı** | `88 € / koltuk` | Üretilemeyen her bir koltuk başına kaybedilen brüt katkı marjı (What-If'ten değiştirilebilir). |
| **OEM Gecikme Cezası** | `45 € / koltuk` | JIS penceresini kaçıran her koltuk için OEM sözleşme cezası / acil lojistik riski (What-If'ten değiştirilebilir). |
| **Müdahalesiz Brüt Kayıp** | Örn. `-14.630 €` | `Kayıp Koltuk × (88 € + 45 €)` — Hiçbir aksiyon alınmazsa oluşacak toplam zarar. |
| **Net Finansal Etki (`saved_euro`)** | Örn. `+14.180 €` | `(Kurtarılan Koltuk × 133 €) - Müdahale Maliyeti (ör. -450 € bakım)` |
| **Hat Hızı +%10 (Riskli Kart)** | Örn. `-3.463 €` | Anlık maliyeti `0 €` görünür ama Final Kalite'de rework/hurda oranını `%8+` seviyesine çıkardığı için **gizli hurda ve yeniden işleme zararı** yazar. |
| **ROI (%) — Yatırım Geri Dönüşü** | Örn. `%3151` | `(Net Kazanç / Müdahale Maliyeti) × 100` — Harcanan 1 Euro'nun kaç katı tasarruf sağladığını gösterir. |
| **Yıllık Ölçek Potansiyeli** | Örn. `+255.240 €` | Benzer bir vardiya olayının yılda 18 kez proaktif önlenmesi varsayımıyla tek hattın yıllık finansal kazanımı. |

### 4. İstasyon Telemetrisindeki "Kuyruk 11, Kuyruk 7, Çevrim 42.1 sn" Ne Demek?
- **Kuyruk (`WIP` — Work In Progress / Ara Stok):** O istasyonda işlem görmek için **sırada bekleyen koltuk/parça sayısıdır**.
  - **`Kuyruk 7` veya `Kuyruk 11` (Normal):** Sağlıklı tampon (buffer). Bir önceki istasyon kısa süre yavaşlasa bile bir sonraki istasyon parçasız kalmaz.
  - **`Kuyruk 53` veya `Kuyruk 74` (Kritik Darboğaz!):** Önceki istasyon sürekli parça gönderiyor ama bu istasyon yavaşladığı için önünde devasa bir koltuk yığılması oluşmuş demektir.
- **Çevrim Süresi (`42.1 sn`):** Bir istasyonun **1 adet koltuğu** işleyip bir sonraki istasyona geçirmesi için geçen süredir. Bu süre `43.5 sn`'den `53.0 sn`'ye çıkarsa hat ritmini kaybeder.
- **Rework / Hurda (`%`):** Kalite kontrol kapısından geçemeyip yeniden tamire gönderilen (*rework*) veya kullanılamaz hale gelen (*hurda/scrap*) ürün yüzdesidir.
- **Andon:** İstasyonların tepesindeki ışıklı ikaz kuleleri ve tavandaki dijital ekrandır (**Yeşil:** Normal, **Sarı:** Uyarı, **Kırmızı:** Kritik Darboğaz/Alarm).
- **CO₂ / Enerji Kazanımı (`kg`):** Önlenen hurda üretim ve boşa çalışan fırın/makineler sayesinde tasarruf edilen tahmini karbon salımıdır.

### 5. "▶ Oynat" Butonu Neden Var ve Basınca Altta Açılan Kartlar Ne?
- **Zaman Makinesi Mantığı:** `T+0 Saat` fabrikanın **şu anki** sağlıklı halidir. Ancak amaç, arıza olmasını beklemek değil **geleceği önceden izlemektir**.
- **▶ Oynat Butonu:** Zaman sürgüsünü otomatik olarak 2'şer saat ileri sarar (`T+0 → T+48 Saat`), böylece önümüzdeki 2 gün boyunca fabrikada neler yaşanacağını **hızlandırılmış bir film (time-lapse)** gibi canlı izlersiniz.
- **Altta Açılan 3 Müdahale (What-If) Kartı:** Zaman makinesi risk eşiğine (`T+10s` civarı) geldiğinde ekranda alarm çalar ve yöneticiye **3 karar seçeneği** sunulur:
  1. **Kart 1 — Önleyici Bakım / Kalibrasyon (AI Önerisi):** Küçük bir planlı bakım bütçesiyle (`-450 €`) krizi doğmadan çözer; en yüksek net kazancı ve `%99.5` OEM JIS uyumunu sağlar.
  2. **Kart 2 — Dinamik Dengeleme / Yedek Hücre (Esnek Plan):** Ek mesai veya iç lojistik maliyetiyle (`-1.100 €`) hattı ayakta tutar.
  3. **Kart 3 — Hat Hızını %10 Artır (Yüksek Riskli Tuzak Seçenek):** İlk bakışta *"0 € maliyetli bedava çözüm"* gibi görünür ama kalite istasyonunda rework'ü patlatarak **net zarar** ettirir. Yöneticilere sezgisel ama yanlış kararların bedelini kanıtlamak için özellikle tasarlanmıştır.

### 6. İndirilen Yönetici Raporundaki (`📄 Rapor`) Bilgiler Ne Anlama Geliyor?
Üstteki **📄 Rapor** butonuna bastığınızda bilgisayarınıza yazdırılabilir / PDF'e dönüştürülebilir kurumsal bir HTML raporu iner. İçindeki 4 ana bölüm şunlardır:
1. **Üst Özet KPI Kartları & AI Kök Neden Özeti:** Seçili saatteki OEE, OEM JIS SLA, Net € etki ve sorunun teknik nedeni.
2. **Yönetici Senaryo Karşılaştırma Matrisi:** *"Hiçbir şey yapmazsak (Müdahalesiz)"*, *"AI'ın önerisini seçersek (AI Önerisi)"* ve *"Sizin şu an seçtiğiniz karar (Aktif Seçim)"* — 3 senaryonun yan yana kıyaslama tablosu.
3. **İstasyon Bazlı Telemetri & 90 Günlük Kurumsal Vardiya Hafızası:** 4 istasyonun o anki değerleri ile geçmiş 90 günde yaşanmış benzer arızaların eşleşme yüzdesi (`%94` vb.) ve o gün işe yarayan çözümler.
4. **Son Onaylanan Yönetim Kararları & İş Emirleri:** **📊 Yönetim Merkezi → ✅ İş Emri** sekmesinden onaylanan kararların `MF-WO-YYYYMMDD-XXX` iş emri numaralı resmi denetim izi (*audit trail*).

---

## 🤖 Teknik Dürüstlük: AI Karar Günlüğünde Arkada MCP ile Bağlanan Bir AI Var mı?

**Kısa ve net cevap: Hayır, bu projede şu an MCP (Model Context Protocol) kullanılmamaktadır.**

Arkada **3 kademeli hibrit bir AI mimarisi** (`services/ai_advisor.py`) çalışır:

1. **Yerel Ollama LLM (Doğrudan REST HTTP API):**
   - Projeyi `python app.py` ile başlatırsanız ve bilgisayarınızda [Ollama](https://ollama.com/) (`qwen3:8b` veya `.env`'de seçtiğiniz model) çalışıyorsa, backend `POST http://localhost:11434/api/generate` üzerinden **gerçek bir yerel Yapay Zeka modeline** bağlanır ve canlı özet/soru-cevap üretir.
2. **Kurumsal OpenAI-Uyumlu LLM API (Opsiyonel):**
   - `.env` dosyasında `AI_PROVIDER=openai_compatible` ve kurumsal API anahtarınızı tanımlarsanız harici veya şirket içi bir LLM API'sine bağlanabilir.
3. **Deterministik Alan-Uzmanı Motoru (Otomatik Yedek & `file://` Modu):**
   - Ollama kurulu değilse **veya** `templates/index.html` dosyasını Flask çalıştırmadan doğrudan çift tıklayarak (`file://`) açtıysanız, sunumun veya demonun asla hata vermemesi için kodun içindeki mühendislik kurallarına dayalı yerel karar motoru otomatik devreye girer.

> **MCP ne zaman devreye girer?** Bu proje bir **Dijital İkiz & Karar Destek Prototipi (PoC / MVP)** olarak sentetik/parametrik simülasyon verisi kullanır. Gerçek Martur Fompak fabrikasına entegre edilirken **MCP (Model Context Protocol)** sunucuları eklenerek LLM'in doğrudan **SAP PM (Bakım)**, **MES (Üretim Takip)** ve **PLC / OPC-UA sensörlerine** standart araç çağrılarıyla bağlanması sağlanabilir.

---

## 🏗️ Sistem Mimarisi

```mermaid
flowchart LR
    UI["3D Sanal İkiz & Yönetim Kokpiti<br/>(Three.js · Chart.js · Çift Modlu HTML/JS)"] -->|HTTP REST / Yerel Yedek| API["Flask Uygulama Katmanı<br/>(app.py)"]
    API --> SIM["Kestirimci Simülasyon & Finans Motoru<br/>(services/simulation.py)"]
    API --> AI["Hibrit AI Danışmanı<br/>(services/ai_advisor.py)"]
    API --> DEC["Karar Onay & Denetim İzi<br/>(services/decisions.py)"]
    AI -->|Öncelikli On-Premise| OLLAMA["Yerel Ollama LLM<br/>(REST API)"]
    AI -.->|Opsiyonel .env| CORP["Kurumsal OpenAI-Uyumlu LLM"]
    AI -->|Kesintisiz Yedek| FALLBACK["Deterministik Kural & Hafıza Motoru"]
    DEC --> STORE[("Denetim Kaydı<br/>data/decisions_log.json")]
```

---

## 📁 Proje Klasör Yapısı

```text
martur-zaman-makinesi/
├── app.py                      # Flask uygulama giriş noktası ve güvenli REST API uç noktaları
├── requirements.txt            # Python bağımlılıkları
├── .env.example                # Güvenli ortam değişkenleri şablonu (gerçek anahtar içermez)
├── .gitignore                  # .env, gizli anahtarlar, log ve çalışma verilerini hariç tutar
├── docs/images/                # README ve sunum için yüksek çözünürlüklü ekran görüntüleri
├── services/
│   ├── __init__.py
│   ├── simulation.py           # 3 tesis senaryosu, What-If motoru, 48s zaman serisi ve vardiya hafızası
│   ├── ai_advisor.py           # On-premise Ollama / kurumsal LLM ve deterministik yönetici danışmanı
│   └── decisions.py            # İş emri oluşturma ve yönetici karar denetim izi
├── templates/
│   └── index.html              # Hem file:// hem Flask ile çalışan 3D Sanal İkiz ana sayfası
└── static/
    ├── css/style.css           # Aydınlık/Karanlık kurumsal tasarım sistemi
    └── js/
        ├── scene3d.js          # Three.js 3D fabrika (4 makine, operatörler, AGV, Andon, koltuklar)
        └── app.js              # Arayüz kontrolcüsü, Chart.js grafikleri ve yerel yedek simülasyon motoru
```

---

## 🚀 Kurulum ve Çalıştırma

### Seçenek A — En Hızlı Demo (Kurulumsuz, Tek Tıkla)
Depoyu indirdikten sonra **`templates/index.html`** dosyasına doğrudan çift tıklayıp tarayıcıda açabilirsiniz. Yerel simülasyon motoru sayesinde 3D Sanal İkiz, zaman makinesi, 3 tesis senaryosu, What-If sürgüleri, grafikler ve rapor indirme **kurulum gerektirmeden** çalışır.

### Seçenek B — Tam Sunucu + Yerel Yapay Zeka (Flask + Ollama)
```bash
git clone https://github.com/hndnacar/martur-zaman-makinesi.git
cd martur-zaman-makinesi

python -m venv .venv
# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
Copy-Item .env.example .env   # macOS/Linux: cp .env.example .env
python app.py
```
Tarayıcıdan **`http://127.0.0.1:5000`** adresine gidin.

*(İsteğe bağlı canlı yerel LLM için [Ollama](https://ollama.com/) kurup `ollama pull qwen3:8b` çalıştırabilirsiniz.)*

### Paylaşılabilir Demo URL Parametreleri
Sunum sırasında belirli bir senaryo anını tek linkle açmak için URL parametreleri kullanabilirsiniz:
- `http://127.0.0.1:5000/?hour=24` → Doğrudan 24 saat sonrası darboğaz alarmı
- `http://127.0.0.1:5000/?hour=24&card=preventive_maintenance&theme=dark` → Karanlık modda AI koruma görünümü
- `http://127.0.0.1:5000/?scenario=kutahya_foam_b04&hour=20&drawer=finance` → Kütahya hattı finansal analiz çekmecesi

---

## 🔒 Veri Gizliliği ve Güvenlik

- **On-Premise Öncelikli:** Varsayılan `AI_PROVIDER=ollama` ile fabrika verileri dış bulutlara çıkmaz.
- **Sıfır Gömülü Gizli Bilgi:** API anahtarları, gizli tokenlar ve debug ayarları yalnızca `.env` ortam değişkenlerinden okunur; `.env` dosyası `.gitignore` ile korunur.
- **Güvenli Varsayılanlar:** `FLASK_DEBUG` varsayılan olarak `false` gelir; HTTP güvenlik başlıkları (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) ve HTML raporlarda XSS koruması aktiftir.

---

## 🗺️ Kurumsal Entegrasyon Yol Haritası

- [x] **Faz 1 (Tamamlandı):** Canlı 3D Fabrika Sanal İkizi (operatörler, AGV, 4 özgün makine, aşamalı koltuklar, Andon panosu), 48s Zaman Makinesi, 3 Tesis Senaryosu, OEM JIS/SLA Finans Motoru, Vardiya Hafızası, İş Emri Denetim İzi ve Kurul Raporu.
- [ ] **Faz 2 (Saha Telemetrisi):** PLC / SCADA / OPC-UA ve MQTT akışlarından gerçek zamanlı çevrim süresi, sıcaklık, nem ve tork verisi alma.
- [ ] **Faz 3 (MCP + ERP/MES Entegrasyonu):** MCP sunucuları üzerinden SAP PP/PM ve MES sistemlerine doğrudan bağlanıp onaylanan kararları otomatik bakım iş emrine dönüştürme.
- [ ] **Faz 4 (Kurumsal Yetkilendirme):** Azure AD (Entra ID) SSO girişi ve tüm global Martur Fompak tesislerinin tek merkezden izlenmesi.
