/**
 * Martur Fompak | Üretim Hattının Hafızası & Zaman Makinesi
 * Yönetim Karar Destek Arayüz Kontrolcüsü
 */

(function () {
  const stateStore = {
    hour: 0,
    scenarioId: "bursa_jis_a01",
    appliedCard: null,
    params: {
      humidity: 68,
      demand_load: 100,
      unit_margin_eur: 88,
      oem_penalty_eur: 45,
    },
    lastPayload: null,
    playbackTimer: null,
    requestSeq: 0,
    theme: "light",
  };

  let forecastChart = null;

  const $ = (id) => document.getElementById(id);

  function fmtEur(val, showPlus = true) {
    const num = Math.round(Number(val) || 0);
    const sign = num > 0 && showPlus ? "+" : "";
    return `${sign}${num.toLocaleString("tr-TR")} €`;
  }

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 3200);
  }

  // ---------- Sekme Yönetimi ----------
  function initTabs() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-content").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        const panel = $(`tab-${target}`);
        if (panel) panel.classList.add("active");
        if (target === "analytics" && forecastChart) {
          forecastChart.resize();
        }
      });
    });
  }

  // ---------- Tema Yönetimi ----------
  function initTheme() {
    const btn = $("btn-theme");
    btn.addEventListener("click", () => {
      stateStore.theme = stateStore.theme === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", stateStore.theme);
      btn.textContent = stateStore.theme === "dark" ? "☀️ Aydınlık" : "🌙 Karanlık";
      window.MarturScene3D.setTheme(stateStore.theme);
      if (stateStore.lastPayload) {
        renderForecastChart(stateStore.lastPayload.timeline, stateStore.hour);
      }
    });
  }

  // ---------- 48 Saatlik Tahmin Grafiği (Chart.js) ----------
  function renderForecastChart(timeline, currentHour) {
    const ctx = $("forecast-chart").getContext("2d");
    const isDark = stateStore.theme === "dark";
    const gridColor = isDark ? "rgba(148,163,184,0.14)" : "rgba(15,23,42,0.08)";
    const textColor = isDark ? "#cbd5e1" : "#475569";

    const labels = timeline.map((p) => p.label);
    const baselineOee = timeline.map((p) => p.baseline_oee);
    const activeOee = timeline.map((p) => p.active_oee);
    const pointRadii = timeline.map((p) => (p.hour === currentHour ? 6 : 2));

    if (forecastChart) {
      forecastChart.data.labels = labels;
      forecastChart.data.datasets[0].data = baselineOee;
      forecastChart.data.datasets[1].data = activeOee;
      forecastChart.data.datasets[1].pointRadius = pointRadii;
      forecastChart.options.scales.x.ticks.color = textColor;
      forecastChart.options.scales.y.ticks.color = textColor;
      forecastChart.options.scales.x.grid.color = gridColor;
      forecastChart.options.scales.y.grid.color = gridColor;
      forecastChart.options.plugins.legend.labels.color = textColor;
      forecastChart.update("none");
      return;
    }

    forecastChart = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Müdahalesiz OEE (%)",
            data: baselineOee,
            borderColor: "#dc2626",
            backgroundColor: "rgba(220, 38, 38, 0.08)",
            borderDash: [5, 4],
            borderWidth: 2,
            pointRadius: 1.5,
            tension: 0.3,
          },
          {
            label: "Aktif Plan OEE (%)",
            data: activeOee,
            borderColor: "#059669",
            backgroundColor: "rgba(5, 150, 105, 0.14)",
            fill: true,
            borderWidth: 2.5,
            pointRadius: pointRadii,
            pointBackgroundColor: "#0284c7",
            tension: 0.3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            position: "top",
            labels: { boxWidth: 12, font: { size: 10.5, weight: "700" }, color: textColor },
          },
        },
        scales: {
          x: {
            ticks: { maxTicksLimit: 7, font: { size: 10 }, color: textColor },
            grid: { color: gridColor },
          },
          y: {
            min: 60,
            max: 100,
            ticks: {
              font: { size: 10 },
              color: textColor,
              callback: (v) => `%${v}`,
            },
            grid: { color: gridColor },
          },
        },
      },
    });
  }

  // ---------- Arayüzü Güncelle ----------
  function renderUI(payload) {
    stateStore.lastPayload = payload;
    const { state, cards, timeline, comparison, shift_memory, ai_log, ai_engine } = payload;
    const sc = state.scenario;

    // Zaman etiketi
    $("time-label").textContent =
      state.hour === 0 ? "Şimdi (T+0 Saat)" : `Gelecek (T+${state.hour} Saat)`;

    // Üst KPI Şeridi
    const oeeEl = $("kpi-oee");
    oeeEl.textContent = `%${state.overall_oee}`;
    oeeEl.className = "kpi-val " + (state.overall_oee < 85 ? "danger" : state.overall_oee < 92 ? "warning" : "");

    const slaEl = $("kpi-sla");
    slaEl.textContent = `%${state.jis_sla_score}`;
    slaEl.className = "kpi-val " + (state.jis_sla_score < 90 ? "danger" : state.jis_sla_score < 97 ? "warning" : "");

    const lostEl = $("kpi-lost");
    lostEl.textContent = `${state.lost_units} Adet`;
    lostEl.className = "kpi-val " + (state.lost_units > 0 ? "danger" : "");

    const savedEl = $("kpi-saved");
    savedEl.textContent = fmtEur(state.saved_euro);
    savedEl.className = "kpi-val " + (state.saved_euro < 0 ? "danger" : state.saved_euro === 0 ? "neutral" : "");

    const annualEl = $("kpi-annual");
    annualEl.textContent = fmtEur(state.annualized_impact_eur);
    annualEl.className = "kpi-val " + (state.annualized_impact_eur > 0 ? "" : "neutral");

    // 3D Sahne Üstü Risk Bandı
    const banner = $("stage-alert-banner");
    if (state.risk_detected) {
      banner.className = "stage-alert-banner risk";
      $("alert-banner-title").innerHTML = `<span>🚨 ${sc.risk_title}</span><span>T+${state.hour}s</span>`;
      $("alert-banner-sub").textContent =
        `OEM Ceza Riski: ${fmtEur(-state.oem_penalty_risk_eur, false)} • ${state.lost_units} koltuk gecikme riski. Aşağıdan bir müdahale senaryosu test edin.`;
    } else if (state.applied_card === "speed_boost" && state.risk_horizon_active) {
      banner.className = "stage-alert-banner risk";
      $("alert-banner-title").innerHTML = `<span>⚠️ Yan Etki: Kalite/Rework Alarmı</span><span>Rework %${state.rework_rate}</span>`;
      $("alert-banner-sub").textContent =
        `Hız zorlaması Final Kalite'de yığılma yarattı. Net etki ${fmtEur(state.saved_euro)} — AI önerisini (Kart 1) karşılaştırın.`;
    } else if (state.applied_card && state.risk_horizon_active) {
      banner.className = "stage-alert-banner protected";
      $("alert-banner-title").innerHTML = `<span>✅ Hat Korumada · ${sc.line_code}</span><span>ROI %${state.roi_pct}</span>`;
      $("alert-banner-sub").textContent =
        `OEM JIS Uyumu %${state.jis_sla_score} • Net Finansal Koruma ${fmtEur(state.saved_euro)} • CO₂ Kazanımı ${state.co2_saved_kg} kg.`;
    } else {
      banner.className = "stage-alert-banner";
      $("alert-banner-title").innerHTML = `<span>● ${sc.plant} · ${sc.line_code}</span><span>Nominal Akış</span>`;
      $("alert-banner-sub").textContent =
        `${sc.oem_program} — Tahmini darboğaz başlangıcı: T+${state.risk_onset_hour} saat. Zaman makinesini ileri sararak ön izleyin.`;
    }

    // AI Kök Neden Günlüğü
    $("ai-engine-badge").textContent = ai_engine || "Yerel AI Motoru";
    const logEl = $("ai-log");
    logEl.textContent = ai_log;
    logEl.className =
      "ai-log-box" +
      (state.risk_detected || state.applied_card === "speed_boost"
        ? " alert"
        : state.applied_card && state.risk_horizon_active
        ? " success"
        : "");

    // İstasyon Telemetri Listesi
    const stList = $("station-list");
    stList.innerHTML = "";
    state.stations.forEach((st, idx) => {
      const statusText = st.status === "critical" ? "KRİTİK" : st.status === "warning" ? "UYARI" : "NOMİNAL";
      const row = document.createElement("div");
      row.className = "station-item";
      row.title = "3D sahnede bu istasyona odaklanmak için tıklayın";
      row.innerHTML = `
        <div>
          <div class="station-name">${st.code} · ${st.name.split(":")[1] || st.name}</div>
          <div class="station-metrics">OEE %${st.oee} • ${st.cycle} • Kuyruk ${st.queue} • Hurda %${st.scrap_pct}</div>
        </div>
        <span class="status-badge ${st.status}">${statusText}</span>
      `;
      row.addEventListener("click", () => window.MarturScene3D.focusStation(idx));
      stList.appendChild(row);
    });

    // 3D Sahne Güncellemesi
    window.MarturScene3D.updateStations(state.stations, state.risk_detected || state.applied_card === "speed_boost");

    // Finans & Grafik Sekmesi
    renderForecastChart(timeline, state.hour);
    $("metric-roi").textContent = state.roi_pct > 0 ? `%${state.roi_pct}` : state.roi_pct < 0 ? "Negatif" : "—";
    $("metric-co2").textContent = `${state.co2_saved_kg > 0 ? "+" : ""}${state.co2_saved_kg} kg`;
    $("metric-rework").textContent = `%${state.rework_rate}`;
    $("metric-penalty").textContent = fmtEur(-state.oem_penalty_risk_eur, false);

    const tbody = $("comparison-body");
    const rows = [comparison.baseline, comparison.recommended, comparison.active];
    tbody.innerHTML = rows
      .map(
        (r, i) => `
      <tr style="${i === 2 ? "font-weight:700;" : ""}">
        <td>${r.label}</td>
        <td class="mono">%${r.oee}</td>
        <td class="mono">${r.lost_units}</td>
        <td class="mono">%${r.jis_sla_score}</td>
        <td class="mono" style="color:${r.net_euro < 0 ? "var(--danger)" : r.net_euro > 0 ? "var(--success)" : "var(--text-primary)"}">
          ${fmtEur(r.net_euro)}
        </td>
      </tr>
    `
      )
      .join("");

    // Kurumsal Vardiya Hafızası Sekmesi
    const memList = $("memory-list");
    memList.innerHTML = shift_memory
      .map(
        (m) => `
      <div class="memory-card">
        <div class="memory-head">
          <span class="memory-id">${m.id} · ${m.date} (${m.shift})</span>
          <span class="sim-pill">%${m.similarity} Eşleşme</span>
        </div>
        <div style="color:var(--text-muted);font-size:11px;margin-bottom:3px;"><strong>Tetikleyici:</strong> ${m.trigger}</div>
        <div><strong>Bulgu:</strong> ${m.finding}</div>
        <div style="color:var(--success);margin-top:2px;"><strong>Kanıtlanmış Çözüm:</strong> ${m.resolution}</div>
      </div>
    `
      )
      .join("");

    // Karar Onay Özeti
    const chosenCard = cards.find((c) => c.id === state.applied_card);
    if (chosenCard && state.risk_horizon_active) {
      $("approval-summary").innerHTML = `
        <strong>Seçili Aksiyon:</strong> ${chosenCard.title}<br>
        <strong>Sorumlu Ekip:</strong> ${chosenCard.work_order_team}<br>
        <strong>Beklenen Net Etki:</strong> ${fmtEur(chosenCard.net_euro)} · <strong>JIS SLA:</strong> %${chosenCard.jis_sla_score}
      `;
      $("btn-approve-decision").disabled = false;
    } else {
      $("approval-summary").innerHTML =
        `İş emri oluşturmak için zaman çubuğunu <strong>T+${state.risk_onset_hour}s</strong> veya ötesine alıp alttan bir müdahale kartı seçin.`;
      $("btn-approve-decision").disabled = true;
    }

    // Alt Müdahale Kartları
    const cardsEl = $("cards-container");
    cardsEl.innerHTML = "";
    if (!state.risk_horizon_active) {
      cardsEl.innerHTML = `
        <div class="cards-placeholder">
          <span>⏳ <strong>T+${state.hour}s</strong> itibarıyla hat nominal çalışıyor. <strong>T+${state.risk_onset_hour}s</strong> sonrası beklenen <em>"${sc.risk_title}"</em> riskini ve müdahale kartlarını görmek için zamanı ileri sarın.</span>
          <button class="btn btn-primary btn-sm" id="btn-jump-risk">Risk Anına Git (T+${Math.min(48, state.risk_onset_hour + 14)}s) →</button>
        </div>
      `;
      const jumpBtn = $("btn-jump-risk");
      if (jumpBtn) {
        jumpBtn.addEventListener("click", () => {
          const targetH = Math.min(48, Math.ceil((state.risk_onset_hour + 14) / 2) * 2);
          $("time-slider").value = targetH;
          stateStore.hour = targetH;
          stateStore.appliedCard = null;
          runSimulation(true);
        });
      }
      return;
    }

    cards.forEach((c) => {
      const isSelected = state.applied_card === c.id;
      const div = document.createElement("div");
      div.className = `action-card ${isSelected ? "active" : ""} risk-${c.risk_level}`;
      const impactColor = c.net_euro < 0 ? "var(--danger)" : "var(--success)";
      div.innerHTML = `
        <div class="action-card-top">
          <span class="action-badge ${c.risk_level}">${c.badge}</span>
          <span style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:var(--brand-accent);">${c.cost_label}</span>
        </div>
        <div class="action-title">${c.title}</div>
        <div class="action-desc">${c.desc}</div>
        <div class="action-footer">
          <span style="color:var(--text-muted);">JIS %${c.jis_sla_score} · ROI ${c.roi_pct > 0 ? `%${c.roi_pct}` : "Riskli"}</span>
          <span style="color:${impactColor};">${fmtEur(c.net_euro)}</span>
        </div>
      `;
      div.addEventListener("click", () => {
        stateStore.appliedCard = c.id;
        runSimulation(true);
      });
      cardsEl.appendChild(div);
    });
  }

  // ---------- Backend Simülasyon Çağrısı ----------
  async function runSimulation(useLlm = false) {
    const seq = ++stateStore.requestSeq;
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hour: stateStore.hour,
          applied_card: stateStore.appliedCard,
          scenario_id: stateStore.scenarioId,
          params: stateStore.params,
          use_llm: useLlm,
        }),
      });
      if (!res.ok) throw new Error("API Hatası");
      const payload = await res.json();
      if (seq === stateStore.requestSeq) {
        renderUI(payload);
      }
    } catch (err) {
      showToast("Simülasyon sunucusuna erişilemedi.");
    }
  }

  // ---------- Yönetici AI Danışmanı ----------
  async function askCopilot(question) {
    const q = (question || "").trim();
    if (!q) return;
    const ansEl = $("copilot-answer");
    ansEl.textContent = "Analiz ediliyor...";
    ansEl.classList.add("visible");

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          hour: stateStore.hour,
          applied_card: stateStore.appliedCard,
          scenario_id: stateStore.scenarioId,
          params: stateStore.params,
        }),
      });
      const data = await res.json();
      ansEl.textContent = data.answer || "Yanıt üretilemedi.";
    } catch (e) {
      ansEl.textContent = "AI danışmanına bağlanılamadı.";
    }
  }

  // ---------- Karar Onay & Denetim İzi ----------
  async function loadDecisions() {
    try {
      const res = await fetch("/api/decisions");
      const data = await res.json();
      renderDecisions(data.decisions || []);
    } catch (e) {
      // sessiz geç
    }
  }

  function renderDecisions(items) {
    const list = $("decisions-list");
    if (!items.length) {
      list.innerHTML =
        '<div style="font-size:11.5px;color:var(--text-muted);text-align:center;padding:12px;">Henüz onaylanmış iş emri kaydı bulunmuyor.</div>';
      return;
    }
    list.innerHTML = items
      .map(
        (d) => `
      <div class="decision-item">
        <div class="decision-head">
          <span>${d.work_order_id}</span>
          <span>${fmtEur(d.expected_net_eur)}</span>
        </div>
        <div style="font-weight:700;color:var(--text-primary);">${d.card_title}</div>
        <div style="color:var(--text-muted);font-size:10.5px;margin-top:2px;">
          ${d.line_code} (T+${d.hour}s) · ${d.approver_role} · ${d.created_at}
        </div>
        ${d.note ? `<div style="margin-top:4px;color:var(--text-secondary);">Not: ${d.note}</div>` : ""}
      </div>
    `
      )
      .join("");
  }

  async function approveCurrentDecision() {
    const payload = stateStore.lastPayload;
    if (!payload || !payload.state.applied_card) return;
    const chosen = payload.cards.find((c) => c.id === payload.state.applied_card);
    if (!chosen) return;

    try {
      const res = await fetch("/api/decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario_id: payload.state.scenario_id,
          line_code: payload.state.scenario.line_code,
          oem_program: payload.state.scenario.oem_program,
          hour: payload.state.hour,
          card_id: chosen.id,
          card_title: chosen.title,
          approver_role: $("approver-role").value,
          note: $("approver-note").value,
          expected_net_eur: chosen.net_euro,
          jis_sla_score: chosen.jis_sla_score,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        $("approver-note").value = "";
        renderDecisions(data.decisions || []);
        showToast(`✅ İş Emri Oluşturuldu: ${data.decision.work_order_id}`);
      }
    } catch (e) {
      showToast("Karar kaydedilirken hata oluştu.");
    }
  }

  // ---------- Yönetici Raporu İndir ----------
  async function downloadExecutiveReport() {
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hour: stateStore.hour || 24,
          applied_card: stateStore.appliedCard,
          scenario_id: stateStore.scenarioId,
          params: stateStore.params,
        }),
      });
      const htmlContent = await res.text();
      const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `martur-fompak-yonetici-raporu-${stateStore.scenarioId}-T${stateStore.hour || 24}s.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("📄 Yönetici Kurulu Raporu indirildi.");
    } catch (e) {
      showToast("Rapor oluşturulamadı.");
    }
  }

  // ---------- 48s Zaman Makinesi Otomatik Oynatma ----------
  function togglePlayback() {
    const btn = $("btn-play");
    if (stateStore.playbackTimer) {
      clearInterval(stateStore.playbackTimer);
      stateStore.playbackTimer = null;
      btn.textContent = "▶ 48s Oynat";
      return;
    }

    btn.textContent = "⏸ Durdur";
    stateStore.playbackTimer = setInterval(() => {
      let nextH = stateStore.hour + 2;
      if (nextH > 48) {
        nextH = 0;
        stateStore.appliedCard = null;
      }
      stateStore.hour = nextH;
      $("time-slider").value = nextH;
      runSimulation(false);
    }, 550);
  }

  // ---------- Olay Dinleyicileri & Başlatma ----------
  function initControls() {
    $("scenario-select").addEventListener("change", (e) => {
      stateStore.scenarioId = e.target.value;
      stateStore.appliedCard = null;
      runSimulation(true);
    });

    const slider = $("time-slider");
    slider.addEventListener("input", () => {
      stateStore.hour = parseInt(slider.value, 10);
      runSimulation(false);
    });
    slider.addEventListener("change", () => {
      runSimulation(true);
    });

    $("btn-reset").addEventListener("click", () => {
      if (stateStore.playbackTimer) togglePlayback();
      stateStore.hour = 0;
      stateStore.appliedCard = null;
      slider.value = 0;
      runSimulation(false);
    });

    $("btn-play").addEventListener("click", togglePlayback);

    document.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const h = parseInt(btn.dataset.jump, 10);
        stateStore.hour = h;
        slider.value = h;
        runSimulation(true);
      });
    });

    // Kamera Ön Ayarları
    document.querySelectorAll("[data-cam]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-cam]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const mode = btn.dataset.cam;
        if (mode.startsWith("st-")) {
          window.MarturScene3D.focusStation(parseInt(mode.replace("st-", ""), 10));
        } else {
          window.MarturScene3D.setCameraPreset(mode);
        }
      });
    });

    // What-If Parametre Sürgüleri
    const paramDefs = [
      { id: "param-humidity", key: "humidity", fmt: (v) => `%${v}` },
      { id: "param-load", key: "demand_load", fmt: (v) => `%${v}` },
      { id: "param-margin", key: "unit_margin_eur", fmt: (v) => `${v} €` },
      { id: "param-penalty", key: "oem_penalty_eur", fmt: (v) => `${v} €` },
    ];
    paramDefs.forEach(({ id, key, fmt }) => {
      const input = $(id);
      const valEl = $(`${id}-val`);
      input.addEventListener("input", () => {
        const v = Number(input.value);
        stateStore.params[key] = v;
        valEl.textContent = fmt(v);
        runSimulation(false);
      });
    });

    $("btn-reset-params").addEventListener("click", () => {
      stateStore.params = { humidity: 68, demand_load: 100, unit_margin_eur: 88, oem_penalty_eur: 45 };
      $("param-humidity").value = 68;
      $("param-humidity-val").textContent = "%68";
      $("param-load").value = 100;
      $("param-load-val").textContent = "%100";
      $("param-margin").value = 88;
      $("param-margin-val").textContent = "88 €";
      $("param-penalty").value = 45;
      $("param-penalty-val").textContent = "45 €";
      runSimulation(false);
      showToast("What-If parametreleri fabrika varsayılanlarına döndürüldü.");
    });

    // AI Danışman Formu & Hazır Sorular
    $("copilot-form").addEventListener("submit", (e) => {
      e.preventDefault();
      askCopilot($("copilot-input").value);
    });
    document.querySelectorAll("[data-prompt]").forEach((chip) => {
      chip.addEventListener("click", () => {
        $("copilot-input").value = chip.dataset.prompt;
        askCopilot(chip.dataset.prompt);
      });
    });

    // Karar Onay & Rapor İndirme
    $("btn-approve-decision").addEventListener("click", approveCurrentDecision);
    $("btn-export-report").addEventListener("click", downloadExecutiveReport);
  }

  document.addEventListener("DOMContentLoaded", () => {
    window.MarturScene3D.init("canvas-container", "labels-layer", (stationIdx) => {
      showToast(`3D Kamera İstasyon ${stationIdx + 1} üzerine odaklandı.`);
    });
    initTabs();
    initTheme();
    initControls();
    loadDecisions();
    runSimulation(false);
  });
})();
