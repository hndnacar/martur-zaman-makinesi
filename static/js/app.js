/**
 * Martur Fompak | Üretim Hattının Hafızası & Zaman Makinesi
 * 3D Sanal İkiz Odaklı Arayüz & Yönetim Çekmecesi Kontrolcüsü
 */

(function () {
  const store = {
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
    panelCollapsed: false,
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
    el._t = setTimeout(() => el.classList.remove("show"), 3000);
  }

  // ---------- Açılır Yönetim Merkezi Çekmecesi ----------
  function openDrawer(tabName) {
    $("drawer-backdrop").classList.add("open");
    $("exec-drawer").classList.add("open");
    if (tabName) activateDrawerTab(tabName);
    if (forecastChart) setTimeout(() => forecastChart.resize(), 260);
  }

  function closeDrawer() {
    $("drawer-backdrop").classList.remove("open");
    $("exec-drawer").classList.remove("open");
  }

  function activateDrawerTab(name) {
    document.querySelectorAll(".dtab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.dtab === name);
    });
    document.querySelectorAll(".dtab-pane").forEach((p) => {
      p.classList.toggle("active", p.id === `dtab-${name}`);
    });
    if (name === "finance" && forecastChart) {
      setTimeout(() => forecastChart.resize(), 60);
    }
  }

  // ---------- 48s OEE Tahmin Grafiği ----------
  function renderForecastChart(timeline, currentHour) {
    const canvas = $("forecast-chart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const isDark = store.theme === "dark";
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
        plugins: {
          legend: { position: "top", labels: { boxWidth: 12, font: { size: 11, weight: "700" }, color: textColor } },
        },
        scales: {
          x: { ticks: { maxTicksLimit: 7, font: { size: 10 }, color: textColor }, grid: { color: gridColor } },
          y: {
            min: 60,
            max: 100,
            ticks: { font: { size: 10 }, color: textColor, callback: (v) => `%${v}` },
            grid: { color: gridColor },
          },
        },
      },
    });
  }

  // ---------- Arayüzü Güncelle ----------
  function renderUI(payload) {
    store.lastPayload = payload;
    const { state, cards, timeline, comparison, shift_memory, ai_log, ai_engine } = payload;
    const sc = state.scenario;

    $("time-label").textContent = state.hour === 0 ? "Şimdi (T+0 Saat)" : `Gelecek (T+${state.hour} Saat)`;
    $("drawer-sub").textContent = `${sc.plant} · ${sc.line_code} — ${sc.oem_program} (T+${state.hour}s)`;

    // Üst KPI'lar
    const oeeEl = $("kpi-oee");
    oeeEl.textContent = `%${state.overall_oee}`;
    oeeEl.className = "kpi-val " + (state.overall_oee < 85 ? "danger" : state.overall_oee < 92 ? "warning" : "");

    const slaEl = $("kpi-sla");
    slaEl.textContent = `%${state.jis_sla_score}`;
    slaEl.className = "kpi-val " + (state.jis_sla_score < 90 ? "danger" : state.jis_sla_score < 97 ? "warning" : "");

    const lostEl = $("kpi-lost");
    lostEl.textContent = `${state.lost_units} Koltuk`;
    lostEl.className = "kpi-val " + (state.lost_units > 0 ? "danger" : "");

    const savedEl = $("kpi-saved");
    savedEl.textContent = fmtEur(state.saved_euro);
    savedEl.className = "kpi-val " + (state.saved_euro < 0 ? "danger" : state.saved_euro === 0 ? "neutral" : "");

    $("mini-penalty").textContent = fmtEur(-state.oem_penalty_risk_eur, false);
    $("mini-annual").textContent = fmtEur(state.annualized_impact_eur);

    // AI Günlüğü
    $("ai-engine-badge").textContent = ai_engine || "Yerel AI";
    const logEl = $("ai-log");
    logEl.textContent = ai_log;
    logEl.className =
      "ai-log-box" +
      (state.risk_detected || state.applied_card === "speed_boost"
        ? " alert"
        : state.applied_card && state.risk_horizon_active
        ? " success"
        : "");

    // İstasyon Listesi
    const stList = $("station-list");
    stList.innerHTML = "";
    state.stations.forEach((st, idx) => {
      const label = st.status === "critical" ? "KRİTİK" : st.status === "warning" ? "UYARI" : "NOMİNAL";
      const item = document.createElement("div");
      item.className = "station-item";
      item.innerHTML = `
        <div>
          <div class="st-name">${st.code} · ${st.name.split(":")[1] || st.name}</div>
          <div class="st-meta">OEE %${st.oee} · ${st.cycle} · Kuyruk ${st.queue}</div>
        </div>
        <span class="badge ${st.status}">${label}</span>
      `;
      item.addEventListener("click", () => window.MarturScene3D.focusStation(idx));
      stList.appendChild(item);
    });

    // 3D Sanal İkiz Güncellemesi
    window.MarturScene3D.updateFromState(state);

    // Yönetim Çekmecesi Verileri
    renderForecastChart(timeline, state.hour);
    $("metric-roi").textContent = state.roi_pct > 0 ? `%${state.roi_pct}` : state.roi_pct < 0 ? "Negatif" : "—";
    $("metric-co2").textContent = `${state.co2_saved_kg > 0 ? "+" : ""}${state.co2_saved_kg} kg`;
    $("metric-rework").textContent = `%${state.rework_rate}`;
    $("metric-penalty").textContent = fmtEur(-state.oem_penalty_risk_eur, false);

    const rows = [comparison.baseline, comparison.recommended, comparison.active];
    $("comparison-body").innerHTML = rows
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

    $("memory-list").innerHTML = shift_memory
      .map(
        (m) => `
      <div class="memory-card">
        <div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:3px;">
          <span style="color:var(--brand-accent);font-family:var(--font-mono);font-size:11px;">${m.id} · ${m.date} (${m.shift})</span>
          <span style="color:var(--success);font-family:var(--font-mono);font-size:11px;">%${m.similarity} Eşleşme</span>
        </div>
        <div style="color:var(--text-muted);font-size:11px;">Tetikleyici: ${m.trigger}</div>
        <div><strong>Bulgu:</strong> ${m.finding}</div>
        <div style="color:var(--success);"><strong>Çözüm:</strong> ${m.resolution}</div>
      </div>
    `
      )
      .join("");

    const chosen = cards.find((c) => c.id === state.applied_card);
    if (chosen && state.risk_horizon_active) {
      $("approval-summary").innerHTML = `
        <strong>Seçili Aksiyon:</strong> ${chosen.title}<br>
        <strong>Ekip:</strong> ${chosen.work_order_team}<br>
        <strong>Net Etki:</strong> ${fmtEur(chosen.net_euro)} · <strong>JIS SLA:</strong> %${chosen.jis_sla_score}
      `;
      $("btn-approve-decision").disabled = false;
    } else {
      $("approval-summary").innerHTML =
        `İş emri oluşturmak için zaman çubuğunu <strong>T+${state.risk_onset_hour}s</strong> veya ötesine çekip alttan bir müdahale kartı seçin.`;
      $("btn-approve-decision").disabled = true;
    }

    // Alt Müdahale Kartları (yalnızca risk ufkunda açılır, aksi halde 3D sahne ferah kalır)
    const cardsEl = $("cards-container");
    cardsEl.innerHTML = "";
    if (state.risk_horizon_active) {
      cards.forEach((c) => {
        const isSelected = state.applied_card === c.id;
        const cardDiv = document.createElement("div");
        cardDiv.className = `card ${isSelected ? "active" : ""} ${isSelected && c.id === "speed_boost" ? "danger-card" : ""}`;
        cardDiv.innerHTML = `
          <div class="card-header">
            <span>${c.title}</span>
            <span style="color:var(--brand-accent);font-family:var(--font-mono);font-size:11px;">${c.cost_label}</span>
          </div>
          <div class="card-desc">${c.desc}</div>
          <div class="card-footer">
            <span style="color:var(--text-muted);">JIS %${c.jis_sla_score} · ROI ${c.roi_pct > 0 ? `%${c.roi_pct}` : "Riskli"}</span>
            <span style="color:${c.net_euro < 0 ? "var(--danger)" : "var(--success)"};">${fmtEur(c.net_euro)}</span>
          </div>
        `;
        cardDiv.addEventListener("click", () => {
          store.appliedCard = c.id;
          runSimulation(true);
        });
        cardsEl.appendChild(cardDiv);
      });
    }

    // Footer yüksekliği değişince 3D sahneyi pürüzsüz yeniden boyutlandır
    requestAnimationFrame(() => window.MarturScene3D.handleResize());
  }

  // ---------- API İstekleri ----------
  async function runSimulation(useLlm = false) {
    const seq = ++store.requestSeq;
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hour: store.hour,
          applied_card: store.appliedCard,
          scenario_id: store.scenarioId,
          params: store.params,
          use_llm: useLlm,
        }),
      });
      if (!res.ok) throw new Error("API Hatası");
      const payload = await res.json();
      if (seq === store.requestSeq) renderUI(payload);
    } catch (e) {
      showToast("Simülasyon sunucusuna bağlanılamadı.");
    }
  }

  async function askCopilot(question) {
    const q = (question || "").trim();
    if (!q) return;
    const ans = $("copilot-answer");
    ans.textContent = "Analiz ediliyor...";
    ans.classList.add("visible");
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          hour: store.hour,
          applied_card: store.appliedCard,
          scenario_id: store.scenarioId,
          params: store.params,
        }),
      });
      const data = await res.json();
      ans.textContent = data.answer || "Yanıt üretilemedi.";
    } catch (e) {
      ans.textContent = "AI danışmanına bağlanılamadı.";
    }
  }

  async function loadDecisions() {
    try {
      const res = await fetch("/api/decisions");
      const data = await res.json();
      renderDecisions(data.decisions || []);
    } catch (e) {}
  }

  function renderDecisions(items) {
    const list = $("decisions-list");
    if (!items.length) {
      list.innerHTML =
        '<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:12px;">Henüz onaylanmış iş emri kaydı bulunmuyor.</div>';
      return;
    }
    list.innerHTML = items
      .map(
        (d) => `
      <div class="decision-item">
        <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:11px;font-weight:700;color:var(--success);">
          <span>${d.work_order_id}</span>
          <span>${fmtEur(d.expected_net_eur)}</span>
        </div>
        <div style="font-weight:700;">${d.card_title}</div>
        <div style="font-size:11px;color:var(--text-muted);">${d.line_code} (T+${d.hour}s) · ${d.approver_role} · ${d.created_at}</div>
        ${d.note ? `<div style="margin-top:3px;font-size:11.5px;">Not: ${d.note}</div>` : ""}
      </div>
    `
      )
      .join("");
  }

  async function approveDecision() {
    const payload = store.lastPayload;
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
      showToast("Karar kaydedilemedi.");
    }
  }

  async function downloadReport() {
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hour: store.hour || 24,
          applied_card: store.appliedCard,
          scenario_id: store.scenarioId,
          params: store.params,
        }),
      });
      const htmlText = await res.text();
      const blob = new Blob([htmlText], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `martur-fompak-yonetici-raporu-${store.scenarioId}-T${store.hour || 24}s.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("📄 Yönetici Raporu indirildi.");
    } catch (e) {
      showToast("Rapor oluşturulamadı.");
    }
  }

  function togglePlayback() {
    const btn = $("btn-play");
    if (store.playbackTimer) {
      clearInterval(store.playbackTimer);
      store.playbackTimer = null;
      btn.textContent = "▶ Oynat";
      return;
    }
    btn.textContent = "⏸ Durdur";
    store.playbackTimer = setInterval(() => {
      let nextH = store.hour + 2;
      if (nextH > 48) {
        nextH = 0;
        store.appliedCard = null;
      }
      store.hour = nextH;
      $("time-slider").value = nextH;
      runSimulation(false);
    }, 550);
  }

  // ---------- Olay Dinleyicileri ----------
  function initEvents() {
    $("scenario-select").addEventListener("change", (e) => {
      store.scenarioId = e.target.value;
      store.appliedCard = null;
      runSimulation(true);
    });

    const slider = $("time-slider");
    slider.addEventListener("input", () => {
      store.hour = parseInt(slider.value, 10);
      runSimulation(false);
    });
    slider.addEventListener("change", () => runSimulation(true));

    $("btn-play").addEventListener("click", togglePlayback);
    $("btn-reset").addEventListener("click", () => {
      if (store.playbackTimer) togglePlayback();
      store.hour = 0;
      store.appliedCard = null;
      slider.value = 0;
      runSimulation(false);
    });

    document.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const h = parseInt(btn.dataset.jump, 10);
        store.hour = h;
        slider.value = h;
        runSimulation(true);
      });
    });

    // Kamera düğmeleri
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

    // Sağ panel gizle/göster (Tam ekran 3D Sanal İkiz için)
    $("btn-toggle-panel").addEventListener("click", () => {
      store.panelCollapsed = !store.panelCollapsed;
      $("ai-panel").classList.toggle("collapsed", store.panelCollapsed);
      $("btn-toggle-panel").textContent = store.panelCollapsed ? "« Bilgi Paneli" : "Paneli Gizle »";
      setTimeout(() => window.MarturScene3D.handleResize(), 250);
    });

    // Tema geçişi
    $("btn-theme").addEventListener("click", () => {
      store.theme = store.theme === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", store.theme);
      $("btn-theme").textContent = store.theme === "dark" ? "☀️" : "🌙";
      window.MarturScene3D.setTheme(store.theme);
      if (store.lastPayload) renderForecastChart(store.lastPayload.timeline, store.hour);
    });

    // Yönetim Merkezi Çekmecesi
    $("btn-open-drawer").addEventListener("click", () => openDrawer("finance"));
    $("btn-open-drawer-2").addEventListener("click", () => openDrawer("finance"));
    $("btn-close-drawer").addEventListener("click", closeDrawer);
    $("drawer-backdrop").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDrawer();
    });
    document.querySelectorAll(".dtab-btn").forEach((b) => {
      b.addEventListener("click", () => activateDrawerTab(b.dataset.dtab));
    });

    // What-If Sürgüleri
    [
      { id: "param-humidity", key: "humidity", fmt: (v) => `%${v}` },
      { id: "param-load", key: "demand_load", fmt: (v) => `%${v}` },
      { id: "param-margin", key: "unit_margin_eur", fmt: (v) => `${v} €` },
      { id: "param-penalty", key: "oem_penalty_eur", fmt: (v) => `${v} €` },
    ].forEach(({ id, key, fmt }) => {
      const inp = $(id);
      const valEl = $(`${id}-val`);
      inp.addEventListener("input", () => {
        store.params[key] = Number(inp.value);
        valEl.textContent = fmt(inp.value);
        runSimulation(false);
      });
    });

    $("btn-reset-params").addEventListener("click", () => {
      store.params = { humidity: 68, demand_load: 100, unit_margin_eur: 88, oem_penalty_eur: 45 };
      $("param-humidity").value = 68;
      $("param-humidity-val").textContent = "%68";
      $("param-load").value = 100;
      $("param-load-val").textContent = "%100";
      $("param-margin").value = 88;
      $("param-margin-val").textContent = "88 €";
      $("param-penalty").value = 45;
      $("param-penalty-val").textContent = "45 €";
      runSimulation(false);
      showToast("What-If parametreleri sıfırlandı.");
    });

    // AI Danışman & İş Emri & Rapor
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
    $("btn-approve-decision").addEventListener("click", approveDecision);
    $("btn-export-report").addEventListener("click", downloadReport);
  }

  document.addEventListener("DOMContentLoaded", () => {
    window.MarturScene3D.init("canvas-container", "labels-layer", (idx) => {
      showToast(`3D Kamera ST-0${idx + 1} üzerine odaklandı.`);
    });
    initEvents();
    loadDecisions();
    runSimulation(false);
  });
})();
