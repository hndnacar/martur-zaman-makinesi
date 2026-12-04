"""
Martur Fompak | Üretim Hattının Hafızası & Zaman Makinesi
Kurumsal Kestirimci Dijital İkiz & Yönetim Karar Destek Platformu
"""

from __future__ import annotations

import html
import os
import secrets
from datetime import datetime
from typing import Any, Dict

from dotenv import load_dotenv
from flask import Flask, Response, jsonify, render_template, request

from services.ai_advisor import (
    answer_executive_question,
    generate_simulation_reasoning,
    get_ai_config,
)
from services.decisions import create_decision, list_decisions
from services.simulation import (
    DEFAULT_PARAMS,
    calculate_factory_state,
    list_scenarios_meta,
)

load_dotenv()


def create_app() -> Flask:
    application = Flask(__name__, static_folder="static", template_folder="templates")
    application.config["SECRET_KEY"] = os.getenv("SECRET_KEY") or secrets.token_hex(32)
    application.config["JSON_AS_ASCII"] = False

    @application.after_request
    def add_security_headers(response: Response) -> Response:
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    @application.route("/")
    def index() -> str:
        return render_template(
            "index.html",
            scenarios=list_scenarios_meta(),
            default_params=DEFAULT_PARAMS,
        )

    @application.route("/api/health", methods=["GET"])
    def health() -> Response:
        cfg = get_ai_config()
        return jsonify(
            {
                "status": "ok",
                "service": "martur-zaman-makinesi",
                "ai_provider": cfg["provider"],
                "ai_model": cfg["ollama_model"] if cfg["provider"] == "ollama" else (cfg["llm_model"] or "deterministic"),
                "llm_configured": bool(cfg["provider"] == "ollama" or (cfg["llm_base_url"] and cfg["llm_api_key"])),
            }
        )

    @application.route("/api/scenarios", methods=["GET"])
    def scenarios() -> Response:
        return jsonify({"scenarios": list_scenarios_meta(), "default_params": DEFAULT_PARAMS})

    @application.route("/api/simulate", methods=["POST"])
    def simulate() -> Response:
        data: Dict[str, Any] = request.get_json(silent=True) or {}
        try:
            hour = int(data.get("hour", 0))
        except (TypeError, ValueError):
            hour = 0
        applied_card = data.get("applied_card")
        scenario_id = str(data.get("scenario_id", "bursa_jis_a01"))
        raw_params = data.get("params") if isinstance(data.get("params"), dict) else {}
        use_llm = bool(data.get("use_llm", True))

        sim_result = calculate_factory_state(
            hour=hour,
            applied_card=applied_card,
            scenario_id=scenario_id,
            raw_params=raw_params,
        )
        ai_log, ai_engine = generate_simulation_reasoning(sim_result, use_llm=use_llm)

        return jsonify(
            {
                **sim_result,
                "ai_log": ai_log,
                "ai_engine": ai_engine,
            }
        )

    @application.route("/api/ask", methods=["POST"])
    def ask_advisor() -> Response:
        data: Dict[str, Any] = request.get_json(silent=True) or {}
        question = str(data.get("question", "")).strip()
        try:
            hour = int(data.get("hour", 0))
        except (TypeError, ValueError):
            hour = 0
        applied_card = data.get("applied_card")
        scenario_id = str(data.get("scenario_id", "bursa_jis_a01"))
        raw_params = data.get("params") if isinstance(data.get("params"), dict) else {}

        sim_result = calculate_factory_state(
            hour=hour,
            applied_card=applied_card,
            scenario_id=scenario_id,
            raw_params=raw_params,
        )
        answer, ai_engine = answer_executive_question(question, sim_result)
        return jsonify({"answer": answer, "ai_engine": ai_engine})

    @application.route("/api/decisions", methods=["GET", "POST"])
    def decisions_endpoint() -> Response:
        if request.method == "GET":
            return jsonify({"decisions": list_decisions()})

        data: Dict[str, Any] = request.get_json(silent=True) or {}
        if not data.get("card_id"):
            return jsonify({"error": "Onaylanacak bir müdahale kartı seçilmelidir."}), 400

        record = create_decision(data)
        return jsonify({"decision": record, "decisions": list_decisions()}), 201

    @application.route("/api/report", methods=["POST"])
    def export_report() -> Response:
        data: Dict[str, Any] = request.get_json(silent=True) or {}
        try:
            hour = int(data.get("hour", 24))
        except (TypeError, ValueError):
            hour = 24
        applied_card = data.get("applied_card")
        scenario_id = str(data.get("scenario_id", "bursa_jis_a01"))
        raw_params = data.get("params") if isinstance(data.get("params"), dict) else {}

        sim = calculate_factory_state(
            hour=hour,
            applied_card=applied_card,
            scenario_id=scenario_id,
            raw_params=raw_params,
        )
        ai_log, ai_engine = generate_simulation_reasoning(sim, use_llm=False)
        st = sim["state"]
        sc = st["scenario"]
        comp = sim["comparison"]
        decisions = list_decisions(limit=5)
        now_str = datetime.now().strftime("%d.%m.%Y %H:%M")

        def fmt_eur(v: int) -> str:
            sign = "+" if v > 0 else ""
            return f"{sign}{v:,} €".replace(",", ".")

        station_rows = "".join(
            f"""
            <tr>
              <td>{html.escape(s['code'])}</td>
              <td>{html.escape(s['name'])}</td>
              <td>%{s['oee']}</td>
              <td>{html.escape(s['cycle'])}</td>
              <td>{s['queue']} adet</td>
              <td>%{s['scrap_pct']}</td>
              <td><strong>{html.escape(s['status'].upper())}</strong></td>
            </tr>
            """
            for s in st["stations"]
        )

        memory_rows = "".join(
            f"""
            <tr>
              <td>{html.escape(m['id'])}</td>
              <td>{html.escape(m['date'])} ({html.escape(m['shift'])})</td>
              <td>%{m['similarity']}</td>
              <td>{html.escape(m['finding'])}</td>
              <td>{html.escape(m['resolution'])}</td>
            </tr>
            """
            for m in sim["shift_memory"]
        )

        decision_rows = (
            "".join(
                f"""
                <tr>
                  <td>{html.escape(d['work_order_id'])}</td>
                  <td>{html.escape(d['created_at'])}</td>
                  <td>{html.escape(d['line_code'])} (T+{d['hour']}s)</td>
                  <td>{html.escape(d['card_title'])}</td>
                  <td>{html.escape(d['approver_role'])}</td>
                  <td><strong>{fmt_eur(int(d['expected_net_eur']))}</strong></td>
                </tr>
                """
                for d in decisions
            )
            or '<tr><td colspan="6" style="text-align:center;color:#64748b;">Henüz onaylanmış iş emri kaydı bulunmuyor.</td></tr>'
        )

        report_html = f"""<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>Martur Fompak | Yönetici Karar & Simülasyon Raporu</title>
  <style>
    body {{ font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; background: #fff; }}
    .hdr {{ display:flex; justify-content:space-between; align-items:flex-end; border-bottom:3px solid #0f172a; padding-bottom:14px; margin-bottom:22px; }}
    .brand {{ font-size:12px; letter-spacing:1.4px; font-weight:800; color:#0284c7; text-transform:uppercase; }}
    h1 {{ margin:4px 0 0 0; font-size:22px; }}
    .meta {{ text-align:right; font-size:12px; color:#475569; }}
    .kpi-grid {{ display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin-bottom:22px; }}
    .kpi {{ border:1px solid #cbd5e1; border-radius:8px; padding:12px 14px; background:#f8fafc; }}
    .kpi small {{ display:block; font-size:11px; color:#64748b; text-transform:uppercase; font-weight:700; }}
    .kpi strong {{ font-size:20px; color:#0f172a; }}
    .box {{ border:1px solid #cbd5e1; border-left:4px solid #0284c7; background:#f8fafc; padding:14px; border-radius:6px; margin-bottom:20px; }}
    h2 {{ font-size:15px; margin:20px 0 10px 0; color:#0f172a; border-bottom:1px solid #e2e8f0; padding-bottom:6px; }}
    table {{ width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:18px; }}
    th, td {{ border:1px solid #e2e8f0; padding:8px 10px; text-align:left; }}
    th {{ background:#f1f5f9; font-weight:700; }}
    .footer {{ margin-top:26px; font-size:11px; color:#64748b; border-top:1px solid #e2e8f0; padding-top:10px; display:flex; justify-content:space-between; }}
    @media print {{ body {{ margin: 16px; }} }}
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <div class="brand">MARTUR FOMPAK INTERNATIONAL · YÖNETİM KARAR DESTEK RAPORU</div>
      <h1>Üretim Hattının Hafızası & Zaman Makinesi — Yönetici Özeti</h1>
    </div>
    <div class="meta">
      <div><strong>Tesis / Hat:</strong> {html.escape(sc['plant'])} / {html.escape(sc['line_code'])}</div>
      <div><strong>OEM Programı:</strong> {html.escape(sc['oem_program'])}</div>
      <div><strong>Rapor Tarihi:</strong> {now_str} · <strong>Ufuk:</strong> T+{st['hour']} Saat</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi"><small>Hat Verimliliği (OEE)</small><strong>%{st['overall_oee']}</strong></div>
    <div class="kpi"><small>OEM JIS SLA Uyumu</small><strong>%{st['jis_sla_score']}</strong></div>
    <div class="kpi"><small>Net Finansal Etki</small><strong>{fmt_eur(st['saved_euro'])}</strong></div>
    <div class="kpi"><small>Yıllık Ölçek Potansiyeli</small><strong>{fmt_eur(st['annualized_impact_eur'])}</strong></div>
  </div>

  <div class="box">
    <strong>AI Kök Neden & Karar Özeti ({html.escape(ai_engine)}):</strong><br />
    {html.escape(ai_log)}
  </div>

  <h2>1. Yönetici Senaryo Karşılaştırma Matrisi (T+{st['hour']} Saat)</h2>
  <table>
    <thead>
      <tr>
        <th>Senaryo</th><th>OEE</th><th>Kayıp Koltuk</th><th>Rework %</th><th>OEM JIS SLA</th><th>OEM Ceza Riski</th><th>Net Finansal Etki</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>{html.escape(comp['baseline']['label'])}</td>
        <td>%{comp['baseline']['oee']}</td>
        <td>{comp['baseline']['lost_units']} adet</td>
        <td>%{comp['baseline']['rework_rate']}</td>
        <td>%{comp['baseline']['jis_sla_score']}</td>
        <td>{fmt_eur(-comp['baseline']['oem_penalty_risk_eur'])}</td>
        <td><strong>{fmt_eur(comp['baseline']['net_euro'])}</strong></td>
      </tr>
      <tr>
        <td>{html.escape(comp['recommended']['label'])}</td>
        <td>%{comp['recommended']['oee']}</td>
        <td>{comp['recommended']['lost_units']} adet</td>
        <td>%{comp['recommended']['rework_rate']}</td>
        <td>%{comp['recommended']['jis_sla_score']}</td>
        <td>{fmt_eur(-comp['recommended']['oem_penalty_risk_eur'])}</td>
        <td><strong>{fmt_eur(comp['recommended']['net_euro'])}</strong></td>
      </tr>
      <tr>
        <td><strong>Aktif Seçim: {html.escape(comp['active']['label'])}</strong></td>
        <td>%{comp['active']['oee']}</td>
        <td>{comp['active']['lost_units']} adet</td>
        <td>%{comp['active']['rework_rate']}</td>
        <td>%{comp['active']['jis_sla_score']}</td>
        <td>{fmt_eur(-comp['active']['oem_penalty_risk_eur'])}</td>
        <td><strong>{fmt_eur(comp['active']['net_euro'])}</strong></td>
      </tr>
    </tbody>
  </table>

  <h2>2. İstasyon Bazlı Telemetri</h2>
  <table>
    <thead>
      <tr><th>Kod</th><th>İstasyon</th><th>OEE</th><th>Çevrim</th><th>Kuyruk</th><th>Hurda/Rework</th><th>Durum</th></tr>
    </thead>
    <tbody>{station_rows}</tbody>
  </table>

  <h2>3. Kurumsal Vardiya Hafızası (90 Günlük Benzer Olay Eşleşmeleri)</h2>
  <table>
    <thead>
      <tr><th>Kayıt ID</th><th>Tarih / Vardiya</th><th>Benzerlik</th><th>Bulgu</th><th>Kanıtlanmış Çözüm</th></tr>
    </thead>
    <tbody>{memory_rows}</tbody>
  </table>

  <h2>4. Son Onaylanan Yönetim Kararları & İş Emirleri</h2>
  <table>
    <thead>
      <tr><th>İş Emri No</th><th>Tarih</th><th>Hat / Ufuk</th><th>Seçilen Aksiyon</th><th>Onaylayan</th><th>Beklenen Net Etki</th></tr>
    </thead>
    <tbody>{decision_rows}</tbody>
  </table>

  <div class="footer">
    <span>Martur Fompak · Üretim Hattının Hafızası & Zaman Makinesi (On-Premise Dijital İkiz)</span>
    <span>Gizlilik Sınıfı: Kurumsal İç Kullanım</span>
  </div>
</body>
</html>"""

        return Response(
            report_html,
            mimetype="text/html; charset=utf-8",
            headers={
                "Content-Disposition": f'attachment; filename="martur-fompak-yonetici-raporu-{sc["id"]}-T{st["hour"]}s.html"'
            },
        )

    return application


app = create_app()

if __name__ == "__main__":
    debug_enabled = os.getenv("FLASK_DEBUG", "false").strip().lower() in ("1", "true", "yes")
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "5000"))
    app.run(host=host, port=port, debug=debug_enabled)
