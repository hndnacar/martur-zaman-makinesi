"""
Martur Fompak | Kestirimci Üretim Simülasyonu ve Finansal Etki Motoru.

Otomotiv koltuk montaj hatları (JIS/JIT) için 48 saatlik darboğaz projeksiyonu,
OEM sevkiyat SLA risk analizi, kurumsal vardiya hafızası eşleştirmesi ve
What-If müdahale karşılaştırma matrisi üretir.
"""

from __future__ import annotations

from copy import deepcopy
from typing import Any, Dict, List, Optional


DEFAULT_PARAMS: Dict[str, float] = {
    "humidity": 68.0,
    "demand_load": 100.0,
    "unit_margin_eur": 88.0,
    "oem_penalty_eur": 45.0,
}

BASE_STATIONS: List[Dict[str, Any]] = [
    {
        "id": 0,
        "code": "ST-01",
        "name": "İstasyon 1: Metal İskelet Kaynak",
        "short_name": "Metal Kaynak",
        "oee": 96.0,
        "cycle_sec": 42.1,
        "queue": 8,
        "temp_c": 31.4,
        "scrap_pct": 0.4,
        "status": "normal",
    },
    {
        "id": 1,
        "code": "ST-02",
        "name": "İstasyon 2: Sünger Döküm & Kürleme",
        "short_name": "Sünger Kürleme",
        "oee": 94.0,
        "cycle_sec": 44.0,
        "queue": 11,
        "temp_c": 54.2,
        "scrap_pct": 0.7,
        "status": "normal",
    },
    {
        "id": 2,
        "code": "ST-03",
        "name": "İstasyon 3: Kılıf Dikim & Giydirme",
        "short_name": "Kılıf Giydirme",
        "oee": 95.0,
        "cycle_sec": 43.5,
        "queue": 10,
        "temp_c": 24.8,
        "scrap_pct": 0.6,
        "status": "normal",
    },
    {
        "id": 3,
        "code": "ST-04",
        "name": "İstasyon 4: Final Montaj & Kalite",
        "short_name": "Final Kalite",
        "oee": 97.0,
        "cycle_sec": 41.8,
        "queue": 7,
        "temp_c": 23.2,
        "scrap_pct": 0.3,
        "status": "normal",
    },
]


SCENARIOS: Dict[str, Dict[str, Any]] = {
    "bursa_jis_a01": {
        "id": "bursa_jis_a01",
        "plant": "Bursa Ana Tesis",
        "line_code": "HAT A-01",
        "oem_program": "OEM-1 B-SUV Ön Koltuk (JIS)",
        "shift_capacity": 680,
        "sla_window_min": 180,
        "base_risk_hour": 10,
        "primary_station": 2,
        "secondary_station": 3,
        "base_lost_units": 165,
        "risk_title": "Kılıf Dikim Servo-Tansiyon & Nem Darboğazı",
        "root_cause_summary": (
            "Geçmiş 90 günlük vardiya hafızası ile artan ortam nemi birleştiğinde "
            "İstasyon 3'te kılıf gerdirme servo torku sapıyor; çevrim süresi uzayarak "
            "JIS sevkiyat kuyruğunda kritik yığılma oluşturuyor."
        ),
        "recommended_card": "preventive_maintenance",
        "cards": [
            {
                "id": "preventive_maintenance",
                "badge": "AI ÖNERİSİ",
                "title": "Önleyici Servo Kalibrasyonu",
                "short_title": "Önleyici Kalibrasyon",
                "desc": "Planlı mola (T+6s) sırasında İstasyon 3 servo-tansiyon ve nem telafisi kalibrasyonu uygula.",
                "cost_eur": 450,
                "cost_label": "-450 € Bakım",
                "unit_recovery_ratio": 1.0,
                "oee_target": 95.4,
                "rework_delta": -0.1,
                "co2_delta_kg": 185,
                "risk_level": "low",
                "work_order_team": "Kestirimci Bakım & Otomasyon Ekibi",
            },
            {
                "id": "dynamic_reroute",
                "badge": "ESNEK PLAN",
                "title": "Dinamik Paralel Hücre Dengeleme",
                "short_title": "Dinamik Dengeleme",
                "desc": "İstasyon 3 iş yükünün %30'unu paralel yedek giydirme hücresine kaydır, 2 çapraz yetkin operatör ata.",
                "cost_eur": 1100,
                "cost_label": "-1.100 € Ek Mesai",
                "unit_recovery_ratio": 0.96,
                "oee_target": 93.9,
                "rework_delta": 0.2,
                "co2_delta_kg": 110,
                "risk_level": "medium",
                "work_order_team": "Üretim Planlama & Vardiya Amirliği",
            },
            {
                "id": "speed_boost",
                "badge": "YÜKSEK RİSK",
                "title": "Hat Hızını %10 Artır (Zorlamalı)",
                "short_title": "Hat Hızı +%10",
                "desc": "Anlık bakım yapmadan konveyör hızını artırarak kuyruğu eritmeye çalış (yüksek rework yan etkisi).",
                "cost_eur": 0,
                "cost_label": "0 € Anlık Maliyet",
                "unit_recovery_ratio": 0.67,
                "oee_target": 81.8,
                "rework_delta": 7.8,
                "co2_delta_kg": -140,
                "risk_level": "high",
                "work_order_team": "Tavsiye Edilmez (Kalite Riski)",
            },
        ],
        "shift_memory": [
            {
                "id": "MEM-2026-084",
                "date": "18 gün önce",
                "shift": "Gece Vardiyası (V3)",
                "similarity": 94,
                "trigger": "Ortam Nemi %71 | Kumaş Lot #K-412",
                "finding": "İstasyon 3 servo tork sapması +18%, 42 koltuk rework.",
                "resolution": "15 dk mola içi servo kalibrasyonu ile 0 hat duruşu.",
            },
            {
                "id": "MEM-2026-061",
                "date": "47 gün önce",
                "shift": "Akşam Vardiyası (V2)",
                "similarity": 88,
                "trigger": "Ortam Nemi %66 | Yüksek JIS Sipariş Yükü",
                "finding": "Hat hızı %10 artırıldığında Final Kalite dikiş reddi %8.1'e çıktı.",
                "resolution": "Hız artışı geri alındı; paralel hücreye %25 yük aktarıldı.",
            },
            {
                "id": "MEM-2026-029",
                "date": "79 gün önce",
                "shift": "Gündüz Vardiyası (V1)",
                "similarity": 82,
                "trigger": "Mevsim Geçişi Nem Dalgalanması (%69)",
                "finding": "Kılıf giydirme çevrim süresi 43.5 sn'den 55.2 sn'ye yükseldi.",
                "resolution": "Önleyici tansiyon ayarı ile 12.800 € gecikme cezası önlendi.",
            },
        ],
    },
    "kutahya_foam_b04": {
        "id": "kutahya_foam_b04",
        "plant": "Kütahya Sünger & Montaj Tesisi",
        "line_code": "HAT B-04",
        "oem_program": "OEM-2 C-Segment Arka Koltuk",
        "shift_capacity": 620,
        "sla_window_min": 210,
        "base_risk_hour": 8,
        "primary_station": 1,
        "secondary_station": 2,
        "base_lost_units": 148,
        "risk_title": "Sünger Kürleme Kalıp Sıcaklık Sapması (+4.8°C)",
        "root_cause_summary": (
            "Poliüretan döküm carousel hattında 4 numaralı kalıp bölgesinde termal PID "
            "sürüklenmesi tespit edildi. Kürlenme yoğunluk sapması İstasyon 2 hurda oranını "
            "ve İstasyon 3 bekleme süresini hızla artırıyor."
        ),
        "recommended_card": "preventive_maintenance",
        "cards": [
            {
                "id": "preventive_maintenance",
                "badge": "AI ÖNERİSİ",
                "title": "Termal PID Kalibrasyon & Valf Ayarı",
                "short_title": "Termal PID Ayarı",
                "desc": "Kürleme hattı ısı eşanjörünü T+4s'te otomatik dengele, kalıp sıcaklık profilini stabilize et.",
                "cost_eur": 620,
                "cost_label": "-620 € Bakım/Enerji",
                "unit_recovery_ratio": 1.0,
                "oee_target": 95.1,
                "rework_delta": -0.2,
                "co2_delta_kg": 260,
                "risk_level": "low",
                "work_order_team": "Proses Mühendisliği & Enerji Ekibi",
            },
            {
                "id": "dynamic_reroute",
                "badge": "ESNEK PLAN",
                "title": "Yedek Carousel Kalıp Devreye Alma",
                "short_title": "Yedek Kalıp",
                "desc": "4 numaralı kalıbı baypas edip yedek kalıbı ısıtma döngüsüne alarak akışı koru.",
                "cost_eur": 1350,
                "cost_label": "-1.350 € Kurulum",
                "unit_recovery_ratio": 0.94,
                "oee_target": 93.2,
                "rework_delta": 0.3,
                "co2_delta_kg": 130,
                "risk_level": "medium",
                "work_order_team": "Kalıp Bakım & Vardiya Ekibi",
            },
            {
                "id": "speed_boost",
                "badge": "YÜKSEK RİSK",
                "title": "Kürleme Süresini 5 sn Kısalt (Riskli)",
                "short_title": "Kürleme -5 sn",
                "desc": "Kapasiteyi korumak için kalıp içi kürleme süresini kısalt (köpük çökme ve OEM ret riski).",
                "cost_eur": 0,
                "cost_label": "0 € Anlık Maliyet",
                "unit_recovery_ratio": 0.62,
                "oee_target": 80.4,
                "rework_delta": 8.9,
                "co2_delta_kg": -190,
                "risk_level": "high",
                "work_order_team": "Tavsiye Edilmez (Hurda Patlaması)",
            },
        ],
        "shift_memory": [
            {
                "id": "MEM-2026-091",
                "date": "11 gün önce",
                "shift": "Gündüz Vardiyası (V1)",
                "similarity": 96,
                "trigger": "Kalıp #4 +5.1°C Sapma | Poliol Viskozite Uyarısı",
                "finding": "Kürleme hurda oranı %0.7'den %6.4'e yükseldi.",
                "resolution": "PID valf sıfırlaması 20 dk içinde kaliteyi normale döndürdü.",
            },
            {
                "id": "MEM-2026-053",
                "date": "39 gün önce",
                "shift": "Gece Vardiyası (V3)",
                "similarity": 85,
                "trigger": "Yüksek Nem (%70) + Hızlı Kürleme Denemesi",
                "finding": "Sünger yoğunluk tolerans dışı kaldı, 64 adet iç hurda oluştu.",
                "resolution": "Standart kürleme süresine dönüldü ve kalite kapısı sıkılaştırıldı.",
            },
            {
                "id": "MEM-2026-017",
                "date": "84 gün önce",
                "shift": "Akşam Vardiyası (V2)",
                "similarity": 79,
                "trigger": "Isı Eşanjörü Basınç Düşümü",
                "finding": "Kütahya B-04 hattında 2.5 saatlik darboğaz ve sevkiyat gecikmesi.",
                "resolution": "Önleyici filtre değişimi yıllık bakım planına eklendi.",
            },
        ],
    },
    "bursa_frame_c02": {
        "id": "bursa_frame_c02",
        "plant": "Bursa Metal & İskelet Tesisi",
        "line_code": "HAT C-02",
        "oem_program": "OEM-3 Hafif Ticari Modüler İskelet",
        "shift_capacity": 540,
        "sla_window_min": 240,
        "base_risk_hour": 12,
        "primary_station": 0,
        "secondary_station": 1,
        "base_lost_units": 132,
        "risk_title": "Robot Kaynak Torç Aşınması & Hat Besleme Darboğazı",
        "root_cause_summary": (
            "İstasyon 1'deki 6 eksenli robot kaynak hücresinde tel besleme direnci ve nozul "
            "aşınması kritik eşiğe yaklaştı. Oluşacak mikro duruşlar tüm alt istasyonları "
            "parça bekleme (starvation) moduna sokacak."
        ),
        "recommended_card": "preventive_maintenance",
        "cards": [
            {
                "id": "preventive_maintenance",
                "badge": "AI ÖNERİSİ",
                "title": "Planlı Torç & Nozul Değişimi",
                "short_title": "Torç Değişimi",
                "desc": "Vardiya devir molasında robot kaynak torç nozulu ve tel kılavuzunu 12 dakikada yenile.",
                "cost_eur": 380,
                "cost_label": "-380 € Sarf/Bakım",
                "unit_recovery_ratio": 1.0,
                "oee_target": 95.7,
                "rework_delta": -0.2,
                "co2_delta_kg": 150,
                "risk_level": "low",
                "work_order_team": "Robotik Bakım Teknisyenleri",
            },
            {
                "id": "dynamic_reroute",
                "badge": "ESNEK PLAN",
                "title": "Emniyet İskelet Stoğunu Devreye Al",
                "short_title": "Tampon Stok",
                "desc": "Depodaki 110 adet hazır metal iskeleti hatta besleyerek kaynak bakım penceresini genişlet.",
                "cost_eur": 950,
                "cost_label": "-950 € İç Lojistik",
                "unit_recovery_ratio": 0.95,
                "oee_target": 94.1,
                "rework_delta": 0.1,
                "co2_delta_kg": 95,
                "risk_level": "medium",
                "work_order_team": "İç Lojistik & Malzeme Planlama",
            },
            {
                "id": "speed_boost",
                "badge": "YÜKSEK RİSK",
                "title": "Kaynak Akım & İlerlemeyi %12 Artır",
                "short_title": "Kaynak Hızı +%12",
                "desc": "Nozul değiştirmeden kaynak parametresini yükselt (çapak, sıçrama ve NDT kalite ret riski).",
                "cost_eur": 0,
                "cost_label": "0 € Anlık Maliyet",
                "unit_recovery_ratio": 0.65,
                "oee_target": 82.1,
                "rework_delta": 6.9,
                "co2_delta_kg": -160,
                "risk_level": "high",
                "work_order_team": "Tavsiye Edilmez (Kaynak Kalite Riski)",
            },
        ],
        "shift_memory": [
            {
                "id": "MEM-2026-077",
                "date": "23 gün önce",
                "shift": "Akşam Vardiyası (V2)",
                "similarity": 93,
                "trigger": "Robot-02 Tel Besleme Tork Artışı (+14%)",
                "finding": "4 saat içinde 19 mikro duruş, İstasyon 2-4 toplam 54 dk parça bekledi.",
                "resolution": "Nozul değişimi sonrası OEE 30 dk içinde %96'ya döndü.",
            },
            {
                "id": "MEM-2026-044",
                "date": "52 gün önce",
                "shift": "Gündüz Vardiyası (V1)",
                "similarity": 86,
                "trigger": "Yüksek Sipariş Yükü (%112) | Aşınmış Nozul",
                "finding": "Kaynak akımı artırılınca sıçrama temizliği (rework) %7.2 arttı.",
                "resolution": "Standart parametreye dönülüp 10 dk planlı duruş alındı.",
            },
            {
                "id": "MEM-2026-012",
                "date": "88 gün önce",
                "shift": "Gece Vardiyası (V3)",
                "similarity": 81,
                "trigger": "Koruyucu Gaz Debi Dalgalanması",
                "finding": "Tahribatsız muayene kapısında 28 iskelet karantinaya alındı.",
                "resolution": "Regülatör kalibrasyonu ile sorun tekrarlamadı.",
            },
        ],
    },
}


def sanitize_params(raw: Optional[Dict[str, Any]] = None) -> Dict[str, float]:
    """Kullanıcıdan gelen What-If parametrelerini güvenli aralıklara sınırlar."""
    raw = raw or {}

    def _clamp(key: str, low: float, high: float) -> float:
        try:
            val = float(raw.get(key, DEFAULT_PARAMS[key]))
        except (TypeError, ValueError):
            val = DEFAULT_PARAMS[key]
        return round(max(low, min(high, val)), 1)

    return {
        "humidity": _clamp("humidity", 40.0, 85.0),
        "demand_load": _clamp("demand_load", 80.0, 120.0),
        "unit_margin_eur": _clamp("unit_margin_eur", 40.0, 250.0),
        "oem_penalty_eur": _clamp("oem_penalty_eur", 0.0, 150.0),
    }


def list_scenarios_meta() -> List[Dict[str, Any]]:
    """Arayüzdeki hat/senaryo seçicisi için özet liste döndürür."""
    return [
        {
            "id": sc["id"],
            "plant": sc["plant"],
            "line_code": sc["line_code"],
            "oem_program": sc["oem_program"],
            "shift_capacity": sc["shift_capacity"],
            "sla_window_min": sc["sla_window_min"],
            "risk_title": sc["risk_title"],
        }
        for sc in SCENARIOS.values()
    ]


def _get_risk_onset_hour(scenario: Dict[str, Any], params: Dict[str, float]) -> int:
    """Nem ve sipariş yükü arttıkça darboğazın başlangıç saatini öne çeker."""
    humidity_shift = (params["humidity"] - 68.0) / 6.0  # yüksek nem -> daha erken risk
    load_shift = (params["demand_load"] - 100.0) / 10.0  # yüksek yük -> daha erken risk
    onset = round(scenario["base_risk_hour"] - humidity_shift - load_shift)
    return max(4, min(20, int(onset)))


def _compute_baseline_metrics(
    hour: int, scenario: Dict[str, Any], params: Dict[str, float]
) -> Dict[str, Any]:
    """Müdahale edilmediğinde T+hour anındaki hat metriklerini hesaplar."""
    onset = _get_risk_onset_hour(scenario, params)
    risk_active = hour >= onset

    humidity_factor = 1.0 + max(-0.25, (params["humidity"] - 68.0) * 0.015)
    load_factor = params["demand_load"] / 100.0
    combined_pressure = humidity_factor * load_factor

    if not risk_active:
        return {
            "onset_hour": onset,
            "risk_active": False,
            "severity": 0.0,
            "oee": 95.5,
            "lost_units": 0,
            "rework_rate": 0.6,
            "jis_sla_score": 99.6,
            "oem_penalty_risk_eur": 0,
            "gross_loss_eur": 0,
        }

    raw_sev = (hour - (onset - 2)) / 24.0
    severity = min(1.0, max(0.08, raw_sev * combined_pressure))

    lost_units = int(round(scenario["base_lost_units"] * severity * load_factor))
    oee = round(max(62.0, 95.5 - (19.6 * severity)), 1)
    rework_rate = round(0.6 + (3.8 * severity), 1)
    jis_sla_score = round(max(68.0, 99.6 - (21.5 * severity)), 1)

    unit_loss_eur = lost_units * params["unit_margin_eur"]
    oem_penalty_risk_eur = int(round(lost_units * params["oem_penalty_eur"]))
    gross_loss_eur = int(round(unit_loss_eur + oem_penalty_risk_eur))

    return {
        "onset_hour": onset,
        "risk_active": True,
        "severity": severity,
        "oee": oee,
        "lost_units": lost_units,
        "rework_rate": rework_rate,
        "jis_sla_score": jis_sla_score,
        "oem_penalty_risk_eur": oem_penalty_risk_eur,
        "gross_loss_eur": gross_loss_eur,
    }


def _evaluate_card(
    hour: int,
    scenario: Dict[str, Any],
    params: Dict[str, float],
    card: Dict[str, Any],
    baseline: Dict[str, Any],
) -> Dict[str, Any]:
    """Bir müdahale kartının mevcut senaryo & What-If koşullarına göre finansal ve operasyonel etkisini hesaplar."""
    cost_eur = int(card["cost_eur"])
    if not baseline["risk_active"]:
        return {
            **card,
            "oee": 95.5,
            "lost_units": 0,
            "rework_rate": 0.6,
            "jis_sla_score": 99.6,
            "oem_penalty_risk_eur": 0,
            "gross_avoided_loss_eur": 0,
            "net_euro": -cost_eur,
            "roi_pct": 0,
            "co2_saved_kg": 0,
        }

    severity = baseline["severity"]
    base_lost = baseline["lost_units"]
    unit_value = params["unit_margin_eur"] + params["oem_penalty_eur"]

    if card["id"] == "speed_boost":
        # Hız artışı kuyruğu geçici eritir ama ciddi rework & hurda patlaması yaratır
        remaining_lost = max(12, int(round(base_lost * 0.33)))
        rework_rate = round(0.6 + card["rework_delta"] * (0.6 + 0.4 * severity), 1)
        rework_scrap_cost = int(
            round((scenario["shift_capacity"] * (rework_rate / 100.0)) * (params["unit_margin_eur"] * 0.92))
        )
        oem_penalty_risk = int(round(remaining_lost * params["oem_penalty_eur"] * 1.15))
        # Net etki: müdahale edilmemiş senaryoda kaçınılan görünür kayıp eksi gizli rework+kalite hasarı
        net_euro = -int(round(max(2400, rework_scrap_cost * 0.85)))
        oee = round(max(72.0, card["oee_target"] - 2.0 * (severity - 0.5)), 1)
        jis_sla_score = round(max(78.0, 91.5 - 6.0 * severity), 1)
        roi_pct = -100
        gross_avoided = 0
        co2_saved = int(round(card["co2_delta_kg"] * severity))
    else:
        recovered_units = int(round(base_lost * card["unit_recovery_ratio"]))
        remaining_lost = max(0, base_lost - recovered_units)
        rework_rate = round(max(0.3, 0.6 + card["rework_delta"]), 1)
        oem_penalty_risk = int(round(remaining_lost * params["oem_penalty_eur"]))
        gross_avoided = int(round(recovered_units * unit_value))
        net_euro = int(round(gross_avoided - cost_eur))
        oee = round(card["oee_target"], 1)
        jis_sla_score = round(99.5 if remaining_lost == 0 else max(95.0, 99.5 - remaining_lost * 0.18), 1)
        roi_pct = int(round((net_euro / cost_eur) * 100)) if cost_eur > 0 else 0
        co2_saved = int(round(card["co2_delta_kg"] * (0.4 + 0.6 * severity)))

    return {
        **card,
        "oee": oee,
        "lost_units": remaining_lost,
        "rework_rate": rework_rate,
        "jis_sla_score": jis_sla_score,
        "oem_penalty_risk_eur": oem_penalty_risk,
        "gross_avoided_loss_eur": gross_avoided,
        "net_euro": net_euro,
        "roi_pct": roi_pct,
        "co2_saved_kg": co2_saved,
    }


def calculate_factory_state(
    hour: int,
    applied_card: Optional[str] = None,
    scenario_id: str = "bursa_jis_a01",
    raw_params: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Tam fabrika simülasyon durumunu, 48s tahmin grafiğini ve yönetici kıyas matrisini üretir."""
    hour = max(0, min(48, int(hour)))
    scenario = SCENARIOS.get(scenario_id, SCENARIOS["bursa_jis_a01"])
    params = sanitize_params(raw_params)

    baseline = _compute_baseline_metrics(hour, scenario, params)
    evaluated_cards = [
        _evaluate_card(hour, scenario, params, c, baseline) for c in scenario["cards"]
    ]
    cards_by_id = {c["id"]: c for c in evaluated_cards}

    if applied_card not in cards_by_id:
        applied_card = None

    # İstasyon telemetrisi
    stations = deepcopy(BASE_STATIONS)
    p_idx = scenario["primary_station"]
    s_idx = scenario["secondary_station"]

    # Ortam koşullarının tüm istasyonlara hafif yansıması
    humidity_temp_delta = (params["humidity"] - 68.0) * 0.08
    for st in stations:
        st["temp_c"] = round(st["temp_c"] + humidity_temp_delta, 1)

    if baseline["risk_active"] and not applied_card:
        sev = baseline["severity"]
        stations[p_idx]["oee"] = round(max(52.0, stations[p_idx]["oee"] - 36.0 * sev), 1)
        stations[p_idx]["cycle_sec"] = round(stations[p_idx]["cycle_sec"] + 14.2 * sev, 1)
        stations[p_idx]["queue"] = int(round(stations[p_idx]["queue"] + 64 * sev))
        stations[p_idx]["scrap_pct"] = round(stations[p_idx]["scrap_pct"] + 4.1 * sev, 1)
        stations[p_idx]["temp_c"] = round(stations[p_idx]["temp_c"] + 4.8 * sev, 1)
        stations[p_idx]["status"] = "critical" if sev > 0.35 else "warning"

        stations[s_idx]["oee"] = round(max(65.0, stations[s_idx]["oee"] - 21.0 * sev), 1)
        stations[s_idx]["cycle_sec"] = round(stations[s_idx]["cycle_sec"] + 5.8 * sev, 1)
        stations[s_idx]["queue"] = int(round(stations[s_idx]["queue"] + 22 * sev))
        stations[s_idx]["status"] = "warning"

    elif applied_card == "preventive_maintenance":
        stations[p_idx]["oee"] = 95.4
        stations[p_idx]["cycle_sec"] = 43.1
        stations[p_idx]["queue"] = 11
        stations[p_idx]["scrap_pct"] = 0.4
        stations[p_idx]["status"] = "normal"

    elif applied_card == "dynamic_reroute":
        stations[p_idx]["oee"] = 92.2
        stations[p_idx]["cycle_sec"] = 44.6
        stations[p_idx]["queue"] = 18
        stations[p_idx]["scrap_pct"] = 0.7
        stations[p_idx]["status"] = "normal"

    elif applied_card == "speed_boost":
        stations[p_idx]["oee"] = 95.8
        stations[p_idx]["cycle_sec"] = 39.1
        stations[p_idx]["queue"] = 9
        stations[p_idx]["status"] = "normal"

        # Yan etki: Final kalite istasyonunda rework & kuyruk patlaması
        q_idx = 3
        stations[q_idx]["oee"] = 66.0
        stations[q_idx]["cycle_sec"] = 56.4
        stations[q_idx]["queue"] = 52
        stations[q_idx]["scrap_pct"] = 8.4
        stations[q_idx]["status"] = "critical"

    for st in stations:
        st["cycle"] = f"{st['cycle_sec']:.1f} sn"

    # Aktif seçime göre üst KPI'lar
    if applied_card and baseline["risk_active"]:
        chosen = cards_by_id[applied_card]
        overall_oee = chosen["oee"]
        lost_units = chosen["lost_units"]
        rework_rate = chosen["rework_rate"]
        jis_sla_score = chosen["jis_sla_score"]
        oem_penalty_risk_eur = chosen["oem_penalty_risk_eur"]
        intervention_cost_eur = chosen["cost_eur"]
        gross_avoided_loss_eur = chosen["gross_avoided_loss_eur"]
        saved_euro = chosen["net_euro"]
        roi_pct = chosen["roi_pct"]
        co2_saved_kg = chosen["co2_saved_kg"]
    else:
        overall_oee = baseline["oee"]
        lost_units = baseline["lost_units"]
        rework_rate = baseline["rework_rate"]
        jis_sla_score = baseline["jis_sla_score"]
        oem_penalty_risk_eur = baseline["oem_penalty_risk_eur"]
        intervention_cost_eur = 0
        gross_avoided_loss_eur = 0
        saved_euro = -baseline["gross_loss_eur"] if baseline["risk_active"] else 0
        roi_pct = 0
        co2_saved_kg = 0

    # Yıllıklandırılmış fabrika ölçeği tahmini (yılda ortalama 18 benzer vardiya olayı varsayımıyla)
    recommended_eval = cards_by_id[scenario["recommended_card"]]
    annualized_impact_eur = max(0, recommended_eval["net_euro"]) * 18

    # 48 saatlik zaman serisi (Grafikler için)
    timeline: List[Dict[str, Any]] = []
    for h in range(0, 49, 2):
        b_h = _compute_baseline_metrics(h, scenario, params)
        if applied_card and b_h["risk_active"]:
            c_h = _evaluate_card(h, scenario, params, cards_by_id[applied_card], b_h)
            active_oee = c_h["oee"]
            active_net = c_h["net_euro"]
            active_sla = c_h["jis_sla_score"]
        else:
            active_oee = b_h["oee"]
            active_net = -b_h["gross_loss_eur"] if b_h["risk_active"] else 0
            active_sla = b_h["jis_sla_score"]

        timeline.append(
            {
                "hour": h,
                "label": f"T+{h}s",
                "baseline_oee": b_h["oee"],
                "active_oee": active_oee,
                "baseline_loss_eur": -b_h["gross_loss_eur"] if b_h["risk_active"] else 0,
                "active_net_eur": active_net,
                "baseline_sla": b_h["jis_sla_score"],
                "active_sla": active_sla,
            }
        )

    # Yönetici Karşılaştırma Matrisi
    comparison = {
        "baseline": {
            "label": "Müdahalesiz (Mevcut Seyir)",
            "oee": baseline["oee"],
            "lost_units": baseline["lost_units"],
            "rework_rate": baseline["rework_rate"],
            "jis_sla_score": baseline["jis_sla_score"],
            "oem_penalty_risk_eur": baseline["oem_penalty_risk_eur"],
            "net_euro": -baseline["gross_loss_eur"] if baseline["risk_active"] else 0,
        },
        "recommended": {
            "label": f"AI Önerisi ({recommended_eval['short_title']})",
            "oee": recommended_eval["oee"],
            "lost_units": recommended_eval["lost_units"],
            "rework_rate": recommended_eval["rework_rate"],
            "jis_sla_score": recommended_eval["jis_sla_score"],
            "oem_penalty_risk_eur": recommended_eval["oem_penalty_risk_eur"],
            "net_euro": recommended_eval["net_euro"],
            "roi_pct": recommended_eval["roi_pct"],
        },
        "active": {
            "label": cards_by_id[applied_card]["short_title"] if applied_card else "Müdahale Seçilmedi",
            "oee": overall_oee,
            "lost_units": lost_units,
            "rework_rate": rework_rate,
            "jis_sla_score": jis_sla_score,
            "oem_penalty_risk_eur": oem_penalty_risk_eur,
            "net_euro": saved_euro,
            "roi_pct": roi_pct,
        },
    }

    state = {
        "hour": hour,
        "scenario_id": scenario["id"],
        "scenario": {
            "id": scenario["id"],
            "plant": scenario["plant"],
            "line_code": scenario["line_code"],
            "oem_program": scenario["oem_program"],
            "shift_capacity": scenario["shift_capacity"],
            "sla_window_min": scenario["sla_window_min"],
            "risk_title": scenario["risk_title"],
            "root_cause_summary": scenario["root_cause_summary"],
            "recommended_card": scenario["recommended_card"],
        },
        "applied_card": applied_card,
        "overall_oee": overall_oee,
        "baseline_oee": baseline["oee"],
        "lost_units": lost_units,
        "baseline_lost_units": baseline["lost_units"],
        "rework_rate": rework_rate,
        "jis_sla_score": jis_sla_score,
        "oem_penalty_risk_eur": oem_penalty_risk_eur,
        "intervention_cost_eur": intervention_cost_eur,
        "gross_avoided_loss_eur": gross_avoided_loss_eur,
        "saved_euro": saved_euro,
        "roi_pct": roi_pct,
        "co2_saved_kg": co2_saved_kg,
        "annualized_impact_eur": annualized_impact_eur,
        "risk_detected": baseline["risk_active"] and not applied_card,
        "risk_horizon_active": baseline["risk_active"],
        "risk_onset_hour": baseline["onset_hour"],
        "stations": stations,
    }

    return {
        "state": state,
        "cards": evaluated_cards,
        "timeline": timeline,
        "comparison": comparison,
        "shift_memory": scenario["shift_memory"],
        "params": params,
    }
