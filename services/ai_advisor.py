"""
Martur Fompak | Kurumsal Yapay Zeka Danışmanı & Kök Neden Motoru.

On-premise veri gizliliği için öncelikle yerel Ollama ile çalışır;
opsiyonel olarak ortam değişkenlerinden yapılandırılan OpenAI uyumlu
kurumsal LLM uç noktasına bağlanabilir. Harici LLM erişilemezse
deterministik alan-uzmanı analiz motoru kesintisiz yanıt üretir.
"""

from __future__ import annotations

import os
from typing import Any, Dict, Optional, Tuple

import requests


def get_ai_config() -> Dict[str, Any]:
    """Ortam değişkenlerinden güvenli AI yapılandırmasını okur (anahtarları dışarı sızdırmaz)."""
    provider = os.getenv("AI_PROVIDER", "ollama").strip().lower()
    try:
        timeout = float(os.getenv("AI_TIMEOUT_SECONDS", "2.5"))
    except ValueError:
        timeout = 2.5

    return {
        "provider": provider,
        "timeout": max(0.5, min(15.0, timeout)),
        "ollama_url": os.getenv("OLLAMA_URL", "http://localhost:11434/api/generate").strip(),
        "ollama_model": os.getenv("OLLAMA_MODEL", "qwen3:8b").strip(),
        "llm_base_url": os.getenv("LLM_API_BASE_URL", "").strip(),
        "llm_api_key": os.getenv("LLM_API_KEY", "").strip(),
        "llm_model": os.getenv("LLM_MODEL_NAME", "").strip(),
    }


def _call_llm(prompt: str) -> Tuple[Optional[str], str]:
    """Yapılandırılmış LLM sağlayıcısına güvenli istek atar. Başarısız olursa (None, fallback_engine) döner."""
    cfg = get_ai_config()
    provider = cfg["provider"]

    if provider == "deterministic":
        return None, "Kurumsal Kural & Hafıza Motoru"

    if provider == "ollama":
        try:
            res = requests.post(
                cfg["ollama_url"],
                json={"model": cfg["ollama_model"], "prompt": prompt, "stream": False},
                timeout=cfg["timeout"],
            )
            if res.status_code == 200:
                text = (res.json().get("response") or "").strip()
                if text:
                    return text, f"On-Premise Ollama ({cfg['ollama_model']})"
        except Exception:
            pass
        return None, "Yerel Kestirimci Motor (Ollama Çevrimdışı)"

    if provider == "openai_compatible" and cfg["llm_base_url"] and cfg["llm_api_key"]:
        try:
            endpoint = cfg["llm_base_url"].rstrip("/") + "/chat/completions"
            headers = {
                "Authorization": f"Bearer {cfg['llm_api_key']}",
                "Content-Type": "application/json",
            }
            payload = {
                "model": cfg["llm_model"] or "gpt-4o-mini",
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "Sen Martur Fompak otomotiv koltuk üretim tesisleri için çalışan "
                            "kıdemli bir Üretim Mühendisliği ve Yönetim Karar Destek uzmanısın. "
                            "Kısa, sayısal, yönetici odaklı Türkçe yanıt ver."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.2,
                "max_tokens": 260,
            }
            res = requests.post(endpoint, headers=headers, json=payload, timeout=cfg["timeout"])
            if res.status_code == 200:
                choices = res.json().get("choices") or []
                if choices:
                    content = (choices[0].get("message", {}).get("content") or "").strip()
                    if content:
                        return content, f"Kurumsal LLM ({cfg['llm_model'] or 'API'})"
        except Exception:
            pass
        return None, "Yerel Kestirimci Motor (API Yedek Mod)"

    return None, "Yerel Kestirimci Motor"


def _deterministic_reasoning(sim_result: Dict[str, Any]) -> str:
    state = sim_result["state"]
    params = sim_result["params"]
    sc = state["scenario"]
    card_id = state["applied_card"]
    hour = state["hour"]

    if card_id == "preventive_maintenance":
        return (
            f"✓ AI KARAR DOĞRULAMASI ({sc['line_code']}): Planlı mola içi önleyici müdahale "
            f"darboğazı kökünden giderdi. OEM JIS uyum oranı %{state['jis_sla_score']}, "
            f"net finansal koruma +{state['saved_euro']:,} € (ROI %{state['roi_pct']}) "
            f"ve enerji/atık kazanımı {state['co2_saved_kg']} kg CO₂ olarak doğrulandı."
        ).replace(",", ".")

    if card_id == "dynamic_reroute":
        return (
            f"✓ AI KARAR DOĞRULAMASI ({sc['line_code']}): Esnek yük dengeleme stratejisi ile "
            f"hat duruşu engellendi. Ek operasyon maliyetine rağmen +{state['saved_euro']:,} € "
            f"net katkı korundu; JIS sevkiyat güvenilirliği %{state['jis_sla_score']} seviyesinde."
        ).replace(",", ".")

    if card_id == "speed_boost":
        return (
            f"⚠ AI YAN ETKİ UYARISI ({sc['line_code']}): Zorlamalı hız/parametre artışı "
            f"kısa vadede darboğazı gizlese de Final Kalite istasyonunda rework oranını "
            f"%{state['rework_rate']} seviyesine fırlattı. Net {state['saved_euro']:,} € zarar "
            f"ve {state['oem_penalty_risk_eur']:,} € OEM kalite/gecikme riski oluştu."
        ).replace(",", ".")

    if state["risk_detected"]:
        return (
            f"🚨 KÖK NEDEN ANALİZİ (T+{hour}s | {sc['line_code']}): {sc['root_cause_summary']} "
            f"(Nem: %{params['humidity']:.0f}, Talep Yükü: %{params['demand_load']:.0f}). "
            f"Müdahale edilmezse {state['lost_units']} koltuk gecikecek; OEM ceza riski "
            f"{state['oem_penalty_risk_eur']:,} € dahil toplam {abs(state['saved_euro']):,} € kayıp öngörülüyor."
        ).replace(",", ".")

    return (
        f"● SİSTEM NOMİNAL ({sc['line_code']} | {sc['oem_program']}): Tüm istasyonlar hedef "
        f"çevrim sürelerinde çalışıyor (OEE %{state['overall_oee']}, JIS SLA %{state['jis_sla_score']}). "
        f"Zaman çubuğunu T+{state['risk_onset_hour']} saat sonrasına kaydırarak yaklaşan gizli darboğazı inceleyin."
    )


def generate_simulation_reasoning(sim_result: Dict[str, Any], use_llm: bool = True) -> Tuple[str, str]:
    """Simülasyon durumu için kök neden ve karar doğrulama özetini döndürür."""
    fallback_text = _deterministic_reasoning(sim_result)
    if not use_llm:
        return fallback_text, "Yerel Kestirimci Motor"

    state = sim_result["state"]
    sc = state["scenario"]
    prompt = (
        f"Martur Fompak {sc['plant']} {sc['line_code']} ({sc['oem_program']}) "
        f"T+{state['hour']}s durumu: OEE %{state['overall_oee']}, Kayıp {state['lost_units']} koltuk, "
        f"JIS SLA %{state['jis_sla_score']}, Net Etki {state['saved_euro']} EUR, "
        f"Müdahale: {state['applied_card'] or 'Yok'}. "
        f"Fabrika yönetimine yönelik 2 cümlelik net, sayısal ve aksiyon odaklı Türkçe teknik özet yaz."
    )
    llm_text, engine_label = _call_llm(prompt)
    return (llm_text or fallback_text), engine_label


def answer_executive_question(question: str, sim_result: Dict[str, Any]) -> Tuple[str, str]:
    """Yönetim ekibinin sorduğu karar destek sorularını mevcut simülasyon bağlamıyla yanıtlar."""
    q_clean = (question or "").strip()
    if not q_clean:
        return "Lütfen üretim hattı, maliyet veya OEM sevkiyat riskiyle ilgili bir soru yazın.", "Yerel Kestirimci Motor"

    state = sim_result["state"]
    sc = state["scenario"]
    comp = sim_result["comparison"]
    rec = comp["recommended"]
    base = comp["baseline"]

    prompt = (
        f"Bağlam: Martur Fompak {sc['plant']} {sc['line_code']} ({sc['oem_program']}), T+{state['hour']}s. "
        f"Risk: {sc['risk_title']}. "
        f"Müdahalesiz OEE %{base['oee']}, Kayıp {base['lost_units']} koltuk, Net {base['net_euro']} EUR. "
        f"AI Önerisi ({rec['label']}): OEE %{rec['oee']}, Kayıp {rec['lost_units']} koltuk, Net +{rec['net_euro']} EUR, ROI %{rec['roi_pct']}. "
        f"Yönetici sorusu: {q_clean}\n"
        f"3 kısa madde halinde net, sayısal ve profesyonel Türkçe yönetici yanıtı ver."
    )
    llm_text, engine_label = _call_llm(prompt)
    if llm_text:
        return llm_text, engine_label

    # Zengin bağlam duyarlı deterministik yönetici danışmanı
    q_low = q_clean.lower()
    net_rec = f"+{rec['net_euro']:,} €".replace(",", ".")
    base_loss = f"{abs(base['net_euro']):,} €".replace(",", ".")
    oem_pen = f"{base['oem_penalty_risk_eur']:,} €".replace(",", ".")
    annual = f"+{state['annualized_impact_eur']:,} €".replace(",", ".")

    if any(k in q_low for k in ["yönetim", "kurul", "özet", "sunum", "3 madde"]):
        answer = (
            f"📌 Yönetim Kurulu Özeti ({sc['line_code']} | T+{state['hour']}s):\n"
            f"1) Risk: Müdahale edilmezse {base['lost_units']} koltuk sevkiyat kaybı ve {base_loss} toplam finansal etki (OEM ceza riski {oem_pen}) bekleniyor.\n"
            f"2) Önerilen Karar: {rec['label']} ile OEE %{rec['oee']} seviyesinde korunur, net {net_rec} kazanç (ROI %{rec['roi_pct']}) sağlanır.\n"
            f"3) Ölçek Etkisi: Benzer vardiya darboğazlarının proaktif önlenmesi yıllık bazda tek hatta {annual} değer yaratır."
        )
    elif any(k in q_low for k in ["oem", "ceza", "sevkiyat", "jis", "sla"]):
        answer = (
            f"🚚 OEM JIS/SLA Risk Değerlendirmesi ({sc['oem_program']}):\n"
            f"• Mevcut seyirde JIS uyum oranı %{base['jis_sla_score']} seviyesine düşüyor ve {oem_pen} gecikme cezası riski doğuyor.\n"
            f"• {rec['label']} uygulandığında sevkiyat penceresi ({sc['sla_window_min']} dk) tam korunur ve JIS uyumu %{rec['jis_sla_score']} olur.\n"
            f"• Öneri: Vardiya amiri onayını T+{max(2, state['risk_onset_hour'] - 4)}s öncesinde tamamlayarak sıfır gecikme güvencesi alın."
        )
    elif any(k in q_low for k in ["hız", "rework", "kalite", "hurda", "bakım", "maliyet"]):
        answer = (
            f"⚖️ Bakım Maliyeti vs. Rework Riski Karşılaştırması:\n"
            f"• Hız/parametre zorlaması ilk anda 0 € görünse de kalite istasyonunda rework oranını %8+ seviyesine çekerek gizli maliyet ve OEM ret riski doğurur.\n"
            f"• Önleyici bakım düşük bir başlangıç yatırımı ile %{rec['roi_pct']} ROI sağlar ve hurda oranını %{rec['rework_rate']} düzeyinde tutar.\n"
            f"• Karar Kuralı: Otomotiv Tier-1 üretimde mola içi önleyici müdahale her zaman reaktif hız artışından üstündür."
        )
    else:
        answer = (
            f"🧠 AI Karar Desteği ({sc['line_code']} | T+{state['hour']}s):\n"
            f"• Tespit: {sc['risk_title']} — müdahalesiz durumda OEE %{base['oee']}, potansiyel kayıp {base_loss}.\n"
            f"• En Optimum Aksiyon: {rec['label']} -> Net {net_rec} koruma, %{rec['jis_sla_score']} OEM JIS uyumu.\n"
            f"• Sonraki Adım: Sağ üstten 'Kararı Onayla & İş Emri Oluştur' ile vardiya denetim izine kaydedebilirsiniz."
        )

    return answer, engine_label
