# 🏭 Martur Fompak | Üretim Hattının Hafızası & Zaman Makinesi

> **Otomotiv Tier-1 Koltuk Üretim Hatları (JIS/JIT) için Kestirimci 3D Dijital İkiz, Kurumsal Vardiya Hafızası ve Yönetim Karar Destek Platformu**

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.x-000000?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Three.js](https://img.shields.io/badge/3D_Digital_Twin-Three.js-049EF4?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![On-Premise AI](https://img.shields.io/badge/AI-On--Premise_Ollama_%2F_LLM-059669)](#veri-gizliliği-ve-güvenlik)

---

## 🎯 Amacımız Ne?

Otomotiv yan sanayi (Tier-1) koltuk üretiminde hat duruşları, kalite sapmaları (rework/hurda) ve **OEM Just-In-Sequence (JIS)** sevkiyat gecikmeleri dakikalar içinde binlerce Euro maliyet ve yüksek müşteri cezalarına dönüşür.

**Martur Zaman Makinesi**, üretim yönetimini *"arıza olduktan sonra yangın söndüren"* reaktif yapıdan çıkarıp **48 saat öncesini görebilen proaktif bir karar kokpitine** dönüştürmek için geliştirilmiştir:

- **Geleceği 48 Saat Önceden Görün (Zaman Makinesi):** Ortam koşulları, çevrim süresi sapmaları ve sipariş yükü birleştiğinde hangi istasyonda ne zaman darboğaz oluşacağını önceden simüle eder.
- **Kararları Gerçek Hatta Dokunmadan Test Edin (Karşı-Olgusal / What-If Simülasyon):** *"Bakımı molaya çekelim mi?"*, *"Yükü paralel hücreye aktaralım mı?"* veya *"Hat hızını %10 artıralım mı?"* gibi kararların **OEE, rework, OEM ceza riski ve net € etkisini** uygulamadan önce sayısal olarak karşılaştırır.
- **Kurumsal Vardiya Hafızasını Kalıcı Hale Getirin:** Vardiya değişimlerinde kişilere bağlı kalan saha tecrübelerini (ör. nem artışı + servo tansiyon ilişkisi) 90 günlük aranabilir AI hafızasına dönüştürür.

---

## 📊 Martur Fompak Yönetimine Sağladığı Stratejik Faydalar

| Yönetim Hedefi | Mevcut Reaktif Yaklaşım | Martur Zaman Makinesi ile Kazanım |
| :--- | :--- | :--- |
| **OEM JIS / JIT Sevkiyat Güvencesi** | Darboğaz büyüdükten sonra fark edilir; OEM hat duruş cezası riski doğar. | **OEM JIS SLA Skoru (%)** ve **Ceza Maruziyeti (€)** 10–48 saat önceden görülür; sıfır gecikme için aksiyon alınır. |
| **Finansal Görünürlük & ROI** | Teknik metrikler (çevrim süresi, kuyruk) yönetim kuruluna doğrudan € olarak yansımaz. | Her müdahale seçeneği için **Net € Kazanç, Yatırım Geri Dönüşü (ROI %) ve Yıllıklandırılmış Fabrika Ölçek Etkisi** anlık hesaplanır. |
| **Gizli Yan Etki Tespiti** | "Hat hızını artıralım" gibi sezgisel kararlar Final Kalite'de gizli rework patlaması yaratabilir. | Karşı-olgusal simülasyon, hız artışının yaratacağı **rework %8+ ve net zarar** etkisini önceden kanıtlar. |
| **Kurumsal Hafıza & Standartlaştırma** | Kritik arıza tecrübeleri vardiya amirleri arasında kaybolabilir. | **90 Günlük Vardiya Hafızası** geçmiş benzer olayları (% eşleşme skoru ve kanıtlanmış çözümleriyle) masaya getirir. |
| **Hesap Verebilir Karar Süreci** | Sözlü direktiflerin geriye dönük denetim izi zayıftır. | **Tek Tıkla Karar Onayı & İş Emri (Audit Trail)** ve **Yönetim Kurulu Raporu İndirme** ile tüm kararlar kayıt altına alınır. |
| **Sürdürülebilirlik (ESG / CO₂)** | Plansız duruş ve hurdanın enerji/karbon etkisi görünmez kalır. | Her senaryo için önlenen hurda ve gereksiz çalışma kaynaklı **CO₂ kazanımı (kg)** takip edilir. |

---

## ✨ Öne Çıkan Özellikler

### 1. İnteraktif 3D Dijital İkiz (Three.js)
- 4 ana üretim istasyonu (**ST-01 Metal İskelet Kaynak**, **ST-02 Sünger Döküm & Kürleme**, **ST-03 Kılıf Dikim & Giydirme**, **ST-04 Final Montaj & Kalite**), 6 eksenli robot kollar, Andon ikaz kuleleri ve hareketli araç koltukları.
- Kritik istasyonlarda **nabız atan zemin uyarı halkaları**, tıklanabilir 3D etiketler, kamera ön ayarları (`Genel Bakış`, `ST-01..04`, `Üstten Plan`, `360° Tur`) ve **▶ 48s Otomatik Oynatma**.
- Kontrol odası kullanımına uygun **Aydınlık / Karanlık Kurumsal Tema** geçişi.

### 2. Çoklu Tesis & OEM Program Senaryoları
- **Bursa Ana Tesis · HAT A-01** — OEM-1 B-SUV Ön Koltuk (JIS) *(Kılıf Dikim Servo-Tansiyon & Nem Darboğazı)*
- **Kütahya Sünger & Montaj · HAT B-04** — OEM-2 C-Segment Arka Koltuk *(Sünger Kürleme Kalıp Sıcaklık Sapması)*
- **Bursa Metal & İskelet · HAT C-02** — OEM-3 Ticari Modüler İskelet *(Robot Kaynak Torç Aşınması)*

### 3. Yönetici Finans, 48 Saatlik Grafik & Karşılaştırma Matrisi
- **Chart.js** destekli 48 saatlik *Müdahalesiz OEE* vs. *Aktif Plan OEE* tahmin eğrisi.
- **Yönetici Karşılaştırma Matrisi:** Müdahalesiz Seyir, AI Önerisi ve Aktif Seçimin yan yana OEE, Kayıp Koltuk, JIS SLA ve Net € kıyaslaması.

### 4. 90 Günlük Kurumsal Vardiya Hafızası & What-If Parametre Simülatörü
- Geçmiş vardiya olaylarıyla otomatik benzerlik eşleşmesi ve kanıtlanmış saha çözümleri.
- **What-If Parametreleri:** *Ortam Nemi (%)*, *OEM Sipariş/Vardiya Yükü (%)*, *Birim Koltuk Katkı Payı (€)* ve *OEM JIS Gecikme Cezası (€/adet)* sürgüleri ile canlı duyarlılık analizi.

### 5. Yönetici AI Danışmanı, Karar Onayı & Kurul Raporu
- **Yönetici AI Danışmanı:** Hazır kurul soruları (*"3 maddede özetle"*, *"OEM cezasını nasıl sıfırlarız?"*, *"Bakım vs Rework"*) veya serbest yönetici soruları.
- **Karar Onay & Denetim İzi:** Onaylayan yönetici rolü (`Fabrika Direktörü`, `Üretim Müdürü`, `Bakım Lideri`, vb.) ve not ile otomatik `MF-WO-YYYYMMDD-XXX` iş emri kaydı.
- **Tek Tıkla Yönetici Raporu:** Yazdırılabilir / PDF'e dönüştürülebilir kapsamlı **Yönetim Kurulu Özet Raporu (HTML)** indirme.

---

## 🏗️ Sistem Mimarisi

```mermaid
flowchart LR
    UI["3D Dijital İkiz & Yönetici Kokpiti<br/>(Three.js · Chart.js · HTML/CSS/JS)"] -->|REST JSON| API["Flask Uygulama Katmanı<br/>(app.py)"]
    API --> SIM["Kestirimci Simülasyon & Finans Motoru<br/>(services/simulation.py)"]
    API --> AI["Kurumsal AI Danışmanı<br/>(services/ai_advisor.py)"]
    API --> DEC["Karar Onay & Denetim İzi<br/>(services/decisions.py)"]
    AI -->|Öncelikli On-Premise| OLLAMA["Yerel Ollama LLM<br/>(Veri Fabrika İçinde Kalır)"]
    AI -.->|Opsiyonel .env| CORP["Kurumsal OpenAI-Uyumlu LLM"]
    AI -->|Kesintisiz Yedek| FALLBACK["Deterministik Alan-Uzmanı Motoru"]
    DEC --> STORE[("Yerel Denetim Kaydı<br/>data/decisions_log.json")]
```

---

## 📁 Proje Klasör Yapısı

```text
martur-zaman-makinesi/
├── app.py                      # Flask uygulama giriş noktası ve güvenli REST API uç noktaları
├── requirements.txt            # Python bağımlılıkları
├── .env.example                # Güvenli ortam değişkenleri şablonu (gerçek anahtar içermez)
├── .gitignore                  # Gizli dosya, .env, log ve çalışma verileri hariç tutma kuralları
├── services/
│   ├── __init__.py
│   ├── simulation.py           # 3 tesis senaryosu, What-If motoru, 48s zaman serisi ve vardiya hafızası
│   ├── ai_advisor.py           # On-premise Ollama / kurumsal LLM ve deterministik yönetici danışmanı
│   └── decisions.py            # İş emri oluşturma ve yönetici karar denetim izi
├── templates/
│   └── index.html              # Ana kurumsal yönetim kokpiti şablonu
└── static/
    ├── css/style.css           # Aydınlık/Karanlık kurumsal tasarım sistemi
    └── js/
        ├── scene3d.js          # Three.js 3D dijital ikiz sahne motoru
        └── app.js              # Arayüz kontrolcüsü, Chart.js grafikleri ve API iletişimi
```

---

## 🚀 Kurulum ve Çalıştırma

### 1. Depoyu Klonlayın ve Sanal Ortam Oluşturun
```bash
git clone https://github.com/hndnacar/martur-zaman-makinesi.git
cd martur-zaman-makinesi

python -m venv .venv
# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

### 2. Ortam Değişkenlerini Yapılandırın (`.env`)
```bash
# Windows (PowerShell):
Copy-Item .env.example .env
# macOS / Linux:
# cp .env.example .env
```
`.env` dosyasını açarak kendi ortamınıza göre düzenleyin (örneğin `SECRET_KEY`, `AI_PROVIDER`, `OLLAMA_MODEL`).

> **Not:** Ollama yüklü olmasa dahi uygulama **sıfır kesinti** ile deterministik alan-uzmanı motoru üzerinden eksiksiz çalışır. Yerel LLM zenginleştirmesi için [Ollama](https://ollama.com/) kurup `ollama pull qwen3:8b` komutunu çalıştırabilirsiniz.

### 3. Uygulamayı Başlatın
```bash
python app.py
```
Tarayıcınızdan **`http://127.0.0.1:5000`** adresine gidin.

### Üretim (Production) Çalıştırma Örneği
```bash
gunicorn -w 2 -b 0.0.0.0:5000 "app:app"
```

---

## 🔌 REST API Uç Noktaları

| Yöntem | Uç Nokta | Açıklama |
| :--- | :--- | :--- |
| `GET` | `/` | Ana 3D Dijital İkiz & Yönetim Karar Kokpiti arayüzü |
| `GET` | `/api/health` | Servis sağlık durumu ve hassas olmayan AI sağlayıcı bilgisi |
| `GET` | `/api/scenarios` | Tanımlı Martur Fompak tesis/hat senaryoları ve varsayılan What-If değerleri |
| `POST` | `/api/simulate` | Seçilen saat (`0..48`), senaryo, müdahale kartı ve What-If parametreleriyle tam simülasyon |
| `POST` | `/api/ask` | Yönetici AI Danışmanı bağlam duyarlı soru-cevap servisi |
| `GET / POST` | `/api/decisions` | Onaylanan yönetim kararlarını listeler veya yeni iş emri oluşturur |
| `POST` | `/api/report` | İndirilebilir/yazdırılabilir HTML Yönetim Kurulu Özet Raporu üretir |

---

## 🔒 Veri Gizliliği ve Güvenlik

- **On-Premise Öncelikli Mimari:** Varsayılan `AI_PROVIDER=ollama` ayarı ile hiçbir üretim verisi dış bulut servislerine gönderilmez.
- **Sıfır Gömülü Gizli Bilgi (Zero Hardcoded Secrets):** Tüm anahtarlar, URL'ler ve debug ayarları yalnızca `.env` ortam değişkenlerinden okunur; `.env` ve çalışma zamanı kayıtları `.gitignore` ile koruma altındadır.
- **Güvenli Varsayılanlar:** `FLASK_DEBUG` varsayılan olarak `false` gelir; HTTP güvenlik başlıkları (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) ve raporlarda HTML kaçış (XSS koruması) aktiftir.

---

## 🗺️ Kurumsal Entegrasyon Yol Haritası

- [ ] **Faz 1 (Mevcut):** 3D Dijital İkiz, 48s Zaman Makinesi, Çoklu Tesis Senaryoları, OEM JIS/SLA Finans Motoru, Vardiya Hafızası, Karar Denetim İzi ve Kurul Raporu.
- [ ] **Faz 2 (Saha Entegrasyonu):** PLC / SCADA / OPC-UA ve MQTT akışlarından canlı çevrim süresi, sıcaklık, nem ve tork telemetrisi besleme.
- [ ] **Faz 3 (ERP / MES Bağlantısı):** SAP PP/PM ve MES ile çift yönlü entegrasyon — onaylanan iş emirlerinin otomatik bakım talebine (SAP PM) dönüştürülmesi.
- [ ] **Faz 4 (Yetkilendirme & Çoklu Tesis):** Kurumsal SSO / Azure AD (Entra ID) girişi, rol bazlı onay matrisi ve tüm global Martur Fompak tesislerinin tek haritada izlenmesi.
