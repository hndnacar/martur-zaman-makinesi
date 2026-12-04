/**
 * Martur Fompak | Üretim Hattının Hafızası & Zaman Makinesi
 * 3D Sanal İkiz Odaklı Arayüz & Yönetim Çekmecesi Kontrolcüsü
 *
 * Çift Modlu Çalışma:
 *  - Flask sunucusu aktifken (http/https) canlı REST API + Ollama/LLM kullanır.
 *  - index.html doğrudan tarayıcıda açıldığında (file://) dahili yerel motorla
 *    sıfır hata ve %100 aynı özelliklerle kesintisiz çalışır.
 */

(function () {
  const IS_FILE_MODE = window.location.protocol === "file:";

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

  // =========================================================================
  // YEREL YEDEK SİMÜLASYON MOTORU (file:// veya çevrimdışı mod için)
  // =========================================================================
  const LOCAL_SCENARIOS = {
    bursa_jis_a01: {
      id: "bursa_jis_a01",
      plant: "Bursa Ana Tesis",
      line_code: "HAT A-01",
      oem_program: "OEM-1 B-SUV Ön Koltuk (JIS)",
      shift_capacity: 680,
      sla_window_min: 180,
      base_risk_hour: 10,
      primary_station: 2,
      secondary_station: 3,
      base_lost_units: 165,
      risk_title: "Kılıf Dikim Servo-Tansiyon & Nem Darboğazı",
      root_cause_summary:
        "Geçmiş 90 günlük vardiya hafızası ile artan ortam nemi birleştiğinde İstasyon 3'te kılıf gerdirme servo torku sapıyor ve JIS kuyruğunda kritik yığılma oluşturuyor.",
      recommended_card: "preventive_maintenance",
      cards: [
        {
          id: "preventive_maintenance",
          title: "Önleyici Servo Kalibrasyonu",
          short_title: "Önleyici Kalibrasyon",
          desc: "Planlı mola (T+6s) sırasında İstasyon 3 servo-tansiyon ve nem telafisi kalibrasyonu uygula.",
          cost_eur: 450,
          cost_label: "-450 € Bakım",
          unit_recovery_ratio: 1.0,
          oee_target: 95.4,
          rework_delta: -0.1,
          co2_delta_kg: 185,
          work_order_team: "Kestirimci Bakım & Otomasyon Ekibi",
        },
        {
          id: "dynamic_reroute",
          title: "Dinamik Paralel Hücre Dengeleme",
          short_title: "Dinamik Dengeleme",
          desc: "İstasyon 3 iş yükünün %30'unu paralel yedek giydirme hücresine kaydır, 2 operatör ata.",
          cost_eur: 1100,
          cost_label: "-1.100 € Ek Mesai",
          unit_recovery_ratio: 0.96,
          oee_target: 93.9,
          rework_delta: 0.2,
          co2_delta_kg: 110,
          work_order_team: "Üretim Planlama & Vardiya Amirliği",
        },
        {
          id: "speed_boost",
          title: "Hat Hızını %10 Artır (Zorlamalı)",
          short_title: "Hat Hızı +%10",
          desc: "Anlık bakım yapmadan konveyör hızını artırarak kuyruğu eritmeye çalış (yüksek rework riski).",
          cost_eur: 0,
          cost_label: "0 € Anlık Maliyet",
          unit_recovery_ratio: 0.67,
          oee_target: 81.8,
          rework_delta: 7.8,
          co2_delta_kg: -140,
          work_order_team: "Tavsiye Edilmez (Kalite Riski)",
        },
      ],
      shift_memory: [
        { id: "MEM-2026-084", date: "18 gün önce", shift: "Gece (V3)", similarity: 94, trigger: "Ortam Nemi %71 | Lot #K-412", finding: "İstasyon 3 servo tork sapması +18%, 42 koltuk rework.", resolution: "15 dk mola içi servo kalibrasyonu ile 0 hat duruşu." },
        { id: "MEM-2026-061", date: "47 gün önce", shift: "Akşam (V2)", similarity: 88, trigger: "Nem %66 | Yüksek JIS Yükü", finding: "Hat hızı +%10 yapıldığında Final Kalite reddi %8.1 oldu.", resolution: "Hız artışı geri alındı; paralel hücreye %25 yük aktarıldı." },
        { id: "MEM-2026-029", date: "79 gün önce", shift: "Gündüz (V1)", similarity: 82, trigger: "Mevsim Geçişi Nemi (%69)", finding: "Çevrim süresi 43.5 sn'den 55.2 sn'ye çıktı.", resolution: "Önleyici tansiyon ayarı ile 12.800 € ceza önlendi." },
      ],
    },
    kutahya_foam_b04: {
      id: "kutahya_foam_b04",
      plant: "Kütahya Sünger & Montaj Tesisi",
      line_code: "HAT B-04",
      oem_program: "OEM-2 C-Segment Arka Koltuk",
      shift_capacity: 620,
      sla_window_min: 210,
      base_risk_hour: 8,
      primary_station: 1,
      secondary_station: 2,
      base_lost_units: 148,
      risk_title: "Sünger Kürleme Kalıp Sıcaklık Sapması (+4.8°C)",
      root_cause_summary:
        "Poliüretan döküm carousel hattında 4 numaralı kalıpta termal PID sürüklenmesi tespit edildi; İstasyon 2 hurda ve İstasyon 3 beklemesi artıyor.",
      recommended_card: "preventive_maintenance",
      cards: [
        { id: "preventive_maintenance", title: "Termal PID Kalibrasyon & Valf Ayarı", short_title: "Termal PID Ayarı", desc: "Isı eşanjörünü T+4s'te dengele, kalıp sıcaklık profilini stabilize et.", cost_eur: 620, cost_label: "-620 € Bakım/Enerji", unit_recovery_ratio: 1.0, oee_target: 95.1, rework_delta: -0.2, co2_delta_kg: 260, work_order_team: "Proses Mühendisliği & Enerji Ekibi" },
        { id: "dynamic_reroute", title: "Yedek Carousel Kalıp Devreye Alma", short_title: "Yedek Kalıp", desc: "4 numaralı kalıbı baypas edip yedek kalıbı ısıtma döngüsüne al.", cost_eur: 1350, cost_label: "-1.350 € Kurulum", unit_recovery_ratio: 0.94, oee_target: 93.2, rework_delta: 0.3, co2_delta_kg: 130, work_order_team: "Kalıp Bakım & Vardiya Ekibi" },
        { id: "speed_boost", title: "Kürleme Süresini 5 sn Kısalt (Riskli)", short_title: "Kürleme -5 sn", desc: "Kapasiteyi korumak için kürleme süresini kısalt (köpük çökme riski).", cost_eur: 0, cost_label: "0 € Anlık Maliyet", unit_recovery_ratio: 0.62, oee_target: 80.4, rework_delta: 8.9, co2_delta_kg: -190, work_order_team: "Tavsiye Edilmez (Hurda Patlaması)" },
      ],
      shift_memory: [
        { id: "MEM-2026-091", date: "11 gün önce", shift: "Gündüz (V1)", similarity: 96, trigger: "Kalıp #4 +5.1°C Sapma", finding: "Kürleme hurda oranı %6.4'e yükseldi.", resolution: "PID valf sıfırlaması 20 dk'da normale döndürdü." },
        { id: "MEM-2026-053", date: "39 gün önce", shift: "Gece (V3)", similarity: 85, trigger: "Nem %70 + Hızlı Kürleme", finding: "64 adet sünger iç hurdaya ayrıldı.", resolution: "Standart kürleme süresine dönüldü." },
      ],
    },
    bursa_frame_c02: {
      id: "bursa_frame_c02",
      plant: "Bursa Metal & İskelet Tesisi",
      line_code: "HAT C-02",
      oem_program: "OEM-3 Ticari Modüler İskelet",
      shift_capacity: 540,
      sla_window_min: 240,
      base_risk_hour: 12,
      primary_station: 0,
      secondary_station: 1,
      base_lost_units: 132,
      risk_title: "Robot Kaynak Torç Aşınması & Besleme Darboğazı",
      root_cause_summary:
        "İstasyon 1'deki kaynak robotunda nozul aşınması mikro duruşları tetikliyor; alt istasyonlar parça bekleme (starvation) moduna giriyor.",
      recommended_card: "preventive_maintenance",
      cards: [
        { id: "preventive_maintenance", title: "Planlı Torç & Nozul Değişimi", short_title: "Torç Değişimi", desc: "Vardiya devir molasında robot kaynak torç nozulunu 12 dakikada yenile.", cost_eur: 380, cost_label: "-380 € Sarf/Bakım", unit_recovery_ratio: 1.0, oee_target: 95.7, rework_delta: -0.2, co2_delta_kg: 150, work_order_team: "Robotik Bakım Teknisyenleri" },
        { id: "dynamic_reroute", title: "Emniyet İskelet Stoğunu Devreye Al", short_title: "Tampon Stok", desc: "Depodaki 110 adet hazır metal iskeleti hatta besleyerek akışı koru.", cost_eur: 950, cost_label: "-950 € İç Lojistik", unit_recovery_ratio: 0.95, oee_target: 94.1, rework_delta: 0.1, co2_delta_kg: 95, work_order_team: "İç Lojistik & Malzeme Planlama" },
        { id: "speed_boost", title: "Kaynak Akım & İlerlemeyi %12 Artır", short_title: "Kaynak Hızı +%12", desc: "Nozul değiştirmeden kaynak akımını yükselt (sıçrama ve NDT ret riski).", cost_eur: 0, cost_label: "0 € Anlık Maliyet", unit_recovery_ratio: 0.65, oee_target: 82.1, rework_delta: 6.9, co2_delta_kg: -160, work_order_team: "Tavsiye Edilmez (Kaynak Riski)" },
      ],
      shift_memory: [
        { id: "MEM-2026-077", date: "23 gün önce", shift: "Akşam (V2)", similarity: 93, trigger: "Robot-02 Tel Besleme Tork +14%", finding: "19 mikro duruş, alt istasyonlarda 54 dk bekleme.", resolution: "Nozul değişimi ile OEE 30 dk'da %96'ya döndü." },
        { id: "MEM-2026-044", date: "52 gün önce", shift: "Gündüz (V1)", similarity: 86, trigger: "Yüksek Yük (%112) + Aşınmış Nozul", finding: "Kaynak akımı artışı sıçrama rework'ünü %7.2 yaptı.", resolution: "Standart parametre + 10 dk planlı bakım." },
      ],
    },
  };

  function computeLocalSimulation(hour, appliedCard, scenarioId, params) {
    const sc = LOCAL_SCENARIOS[scenarioId] || LOCAL_SCENARIOS.bursa_jis_a01;
    const onset = Math.max(4, Math.min(20, Math.round(sc.base_risk_hour - (params.humidity - 68) / 6 - (params.demand_load - 100) / 10)));

    function calcBaseline(h) {
      const active = h >= onset;
      const humF = 1 + Math.max(-0.25, (params.humidity - 68) * 0.015);
      const loadF = params.demand_load / 100;
      if (!active) {
        return { risk_active: false, severity: 0, oee: 95.5, lost_units: 0, rework_rate: 0.6, jis_sla_score: 99.6, oem_penalty_risk_eur: 0, gross_loss_eur: 0 };
      }
      const sev = Math.min(1, Math.max(0.08, ((h - (onset - 2)) / 24) * humF * loadF));
      const lost = Math.round(sc.base_lost_units * sev * loadF);
      const pen = Math.round(lost * params.oem_penalty_eur);
      return {
        risk_active: true,
        severity: sev,
        oee: +(Math.max(62, 95.5 - 19.6 * sev)).toFixed(1),
        lost_units: lost,
        rework_rate: +(0.6 + 3.8 * sev).toFixed(1),
        jis_sla_score: +(Math.max(68, 99.6 - 21.5 * sev)).toFixed(1),
        oem_penalty_risk_eur: pen,
        gross_loss_eur: Math.round(lost * params.unit_margin_eur + pen),
      };
    }

    function evalCard(card, base) {
      if (!base.risk_active) {
        return { ...card, oee: 95.5, lost_units: 0, rework_rate: 0.6, jis_sla_score: 99.6, oem_penalty_risk_eur: 0, net_euro: -card.cost_eur, roi_pct: 0, co2_saved_kg: 0 };
      }
      const unitVal = params.unit_margin_eur + params.oem_penalty_eur;
      if (card.id === "speed_boost") {
        const rem = Math.max(12, Math.round(base.lost_units * 0.33));
        const rw = +(0.6 + card.rework_delta * (0.6 + 0.4 * base.severity)).toFixed(1);
        const rwCost = Math.round(sc.shift_capacity * (rw / 100) * params.unit_margin_eur * 0.92);
        return {
          ...card,
          oee: +(Math.max(72, card.oee_target - 2 * (base.severity - 0.5))).toFixed(1),
          lost_units: rem,
          rework_rate: rw,
          jis_sla_score: +(Math.max(78, 91.5 - 6 * base.severity)).toFixed(1),
          oem_penalty_risk_eur: Math.round(rem * params.oem_penalty_eur * 1.15),
          net_euro: -Math.max(2400, Math.round(rwCost * 0.85)),
          roi_pct: -100,
          co2_saved_kg: Math.round(card.co2_delta_kg * base.severity),
        };
      }
      const rec = Math.round(base.lost_units * card.unit_recovery_ratio);
      const rem = Math.max(0, base.lost_units - rec);
      const net = Math.round(rec * unitVal - card.cost_eur);
      return {
        ...card,
        oee: card.oee_target,
        lost_units: rem,
        rework_rate: +(Math.max(0.3, 0.6 + card.rework_delta)).toFixed(1),
        jis_sla_score: +(rem === 0 ? 99.5 : Math.max(95, 99.5 - rem * 0.18)).toFixed(1),
        oem_penalty_risk_eur: Math.round(rem * params.oem_penalty_eur),
        net_euro: net,
        roi_pct: card.cost_eur > 0 ? Math.round((net / card.cost_eur) * 100) : 0,
        co2_saved_kg: Math.round(card.co2_delta_kg * (0.4 + 0.6 * base.severity)),
      };
    }

    const base = calcBaseline(hour);
    const cards = sc.cards.map((c) => evalCard(c, base));
    const chosen = cards.find((c) => c.id === appliedCard) || null;
    const rec = cards.find((c) => c.id === sc.recommended_card) || cards[0];

    const stations = [
      { id: 0, code: "ST-01", name: "İstasyon 1: Metal İskelet Kaynak", short_name: "Metal Kaynak", oee: 96, cycle_sec: 42.1, queue: 8, scrap_pct: 0.4, status: "normal" },
      { id: 1, code: "ST-02", name: "İstasyon 2: Sünger Döküm & Kürleme", short_name: "Sünger Kürleme", oee: 94, cycle_sec: 44.0, queue: 11, scrap_pct: 0.7, status: "normal" },
      { id: 2, code: "ST-03", name: "İstasyon 3: Kılıf Dikim & Giydirme", short_name: "Kılıf Giydirme", oee: 95, cycle_sec: 43.5, queue: 10, scrap_pct: 0.6, status: "normal" },
      { id: 3, code: "ST-04", name: "İstasyon 4: Final Montaj & Kalite", short_name: "Final Kalite", oee: 97, cycle_sec: 41.8, queue: 7, scrap_pct: 0.3, status: "normal" },
    ];

    if (base.risk_active && !chosen) {
      const p = stations[sc.primary_station];
      const s = stations[sc.secondary_station];
      p.oee = +(Math.max(52, p.oee - 36 * base.severity)).toFixed(1);
      p.cycle_sec = +(p.cycle_sec + 14.2 * base.severity).toFixed(1);
      p.queue = Math.round(p.queue + 64 * base.severity);
      p.status = base.severity > 0.35 ? "critical" : "warning";
      s.oee = +(Math.max(65, s.oee - 21 * base.severity)).toFixed(1);
      s.status = "warning";
    } else if (chosen && chosen.id === "speed_boost" && base.risk_active) {
      stations[3].oee = 66;
      stations[3].cycle_sec = 56.4;
      stations[3].queue = 52;
      stations[3].status = "critical";
    }
    stations.forEach((st) => {
      st.cycle = `${st.cycle_sec.toFixed(1)} sn`;
    });

    const timeline = [];
    for (let h = 0; h <= 48; h += 2) {
      const bh = calcBaseline(h);
      const ch = chosen && bh.risk_active ? evalCard(chosen, bh) : null;
      timeline.push({ hour: h, label: `T+${h}s`, baseline_oee: bh.oee, active_oee: ch ? ch.oee : bh.oee });
    }

    const activeMetrics = chosen && base.risk_active ? chosen : {
      oee: base.oee,
      lost_units: base.lost_units,
      rework_rate: base.rework_rate,
      jis_sla_score: base.jis_sla_score,
      oem_penalty_risk_eur: base.oem_penalty_risk_eur,
      net_euro: base.risk_active ? -base.gross_loss_eur : 0,
      roi_pct: 0,
      co2_saved_kg: 0,
    };

    let ai_log = `● SİSTEM NOMİNAL (${sc.line_code}): Tüm istasyonlar hedef çevrim sürelerinde çalışıyor (OEE %${activeMetrics.oee}). T+${onset} saat sonrasına giderek yaklaşan gizli darboğazı 3D sanal ikiz üzerinde inceleyin.`;
    if (chosen && chosen.id === "preventive_maintenance" && base.risk_active) {
      ai_log = `✓ AI KARAR DOĞRULAMASI (${sc.line_code}): Planlı mola içi önleyici müdahale darboğazı kökünden giderdi. Net ${fmtEur(chosen.net_euro)} (ROI %${chosen.roi_pct}) ve JIS SLA %${chosen.jis_sla_score} doğrulandı.`;
    } else if (chosen && chosen.id === "dynamic_reroute" && base.risk_active) {
      ai_log = `✓ AI KARAR DOĞRULAMASI (${sc.line_code}): Esnek dengeleme ile hat duruşu sıfırlandı; net ${fmtEur(chosen.net_euro)} finansal koruma sağlandı.`;
    } else if (chosen && chosen.id === "speed_boost" && base.risk_active) {
      ai_log = `⚠ AI YAN ETKİ UYARISI (${sc.line_code}): Zorlamalı hız artışı Final Kalite'de rework oranını %${chosen.rework_rate} seviyesine fırlattı (${fmtEur(chosen.net_euro)} zarar).`;
    } else if (base.risk_active) {
      ai_log = `🚨 KÖK NEDEN ANALİZİ (T+${hour}s | ${sc.line_code}): ${sc.root_cause_summary} Müdahale edilmezse ${base.lost_units} koltuk gecikecek (${fmtEur(-base.gross_loss_eur)} etki).`;
    }

    return {
      state: {
        hour,
        scenario_id: sc.id,
        scenario: sc,
        applied_card: chosen ? chosen.id : null,
        overall_oee: activeMetrics.oee,
        lost_units: activeMetrics.lost_units,
        rework_rate: activeMetrics.rework_rate,
        jis_sla_score: activeMetrics.jis_sla_score,
        oem_penalty_risk_eur: activeMetrics.oem_penalty_risk_eur,
        saved_euro: activeMetrics.net_euro,
        roi_pct: activeMetrics.roi_pct,
        co2_saved_kg: activeMetrics.co2_saved_kg,
        annualized_impact_eur: Math.max(0, rec.net_euro) * 18,
        risk_detected: base.risk_active && !chosen,
        risk_horizon_active: base.risk_active,
        risk_onset_hour: onset,
        stations,
      },
      cards,
      timeline,
      comparison: {
        baseline: { label: "Müdahalesiz Seyir", oee: base.oee, lost_units: base.lost_units, jis_sla_score: base.jis_sla_score, net_euro: base.risk_active ? -base.gross_loss_eur : 0 },
        recommended: { label: `AI Önerisi (${rec.short_title})`, oee: rec.oee, lost_units: rec.lost_units, jis_sla_score: rec.jis_sla_score, net_euro: rec.net_euro },
        active: { label: chosen ? chosen.short_title : "Müdahale Seçilmedi", oee: activeMetrics.oee, lost_units: activeMetrics.lost_units, jis_sla_score: activeMetrics.jis_sla_score, net_euro: activeMetrics.net_euro },
      },
      shift_memory: sc.shift_memory,
      ai_log,
      ai_engine: "Yerel AI Motoru Aktif",
    };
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
    document.querySelectorAll(".dtab-btn").forEach((b) => b.classList.toggle("active", b.dataset.dtab === name));
    document.querySelectorAll(".dtab-pane").forEach((p) => p.classList.toggle("active", p.id === `dtab-${name}`));
    if (name === "finance" && forecastChart) setTimeout(() => forecastChart.resize(), 60);
  }

  // ---------- 48s OEE Tahmin Grafiği ----------
  function renderForecastChart(timeline, currentHour) {
    const canvas = $("forecast-chart");
    if (!canvas || typeof Chart === "undefined") return;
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
          { label: "Müdahalesiz OEE (%)", data: baselineOee, borderColor: "#dc2626", borderDash: [5, 4], borderWidth: 2, pointRadius: 1.5, tension: 0.3 },
          { label: "Aktif Plan OEE (%)", data: activeOee, borderColor: "#059669", backgroundColor: "rgba(5, 150, 105, 0.14)", fill: true, borderWidth: 2.5, pointRadius: pointRadii, pointBackgroundColor: "#0284c7", tension: 0.3 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "top", labels: { boxWidth: 12, font: { size: 11, weight: "700" }, color: textColor } } },
        scales: {
          x: { ticks: { maxTicksLimit: 7, font: { size: 10 }, color: textColor }, grid: { color: gridColor } },
          y: { min: 60, max: 100, ticks: { font: { size: 10 }, color: textColor, callback: (v) => `%${v}` }, grid: { color: gridColor } },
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

    window.MarturScene3D.updateFromState(state);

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
        <td class="mono" style="color:${r.net_euro < 0 ? "var(--danger)" : r.net_euro > 0 ? "var(--success)" : "var(--text-primary)"}">${fmtEur(r.net_euro)}</td>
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

    requestAnimationFrame(() => window.MarturScene3D.handleResize());
  }

  // ---------- Simülasyon (Flask API + Otomatik Yerel Yedek) ----------
  async function runSimulation(useLlm = false) {
    const seq = ++store.requestSeq;
    if (!IS_FILE_MODE) {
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
        if (res.ok) {
          const payload = await res.json();
          if (seq === store.requestSeq) renderUI(payload);
          return;
        }
      } catch (e) {
        // Yerel motora sessiz geçiş
      }
    }
    const localPayload = computeLocalSimulation(store.hour, store.appliedCard, store.scenarioId, store.params);
    if (seq === store.requestSeq) renderUI(localPayload);
  }

  async function askCopilot(question) {
    const q = (question || "").trim();
    if (!q) return;
    const ans = $("copilot-answer");
    ans.textContent = "Analiz ediliyor...";
    ans.classList.add("visible");

    if (!IS_FILE_MODE) {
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
        if (res.ok) {
          const data = await res.json();
          ans.textContent = data.answer || "Yanıt üretilemedi.";
          return;
        }
      } catch (e) {}
    }

    const p = store.lastPayload || computeLocalSimulation(store.hour, store.appliedCard, store.scenarioId, store.params);
    const rec = p.comparison.recommended;
    const base = p.comparison.baseline;
    ans.textContent =
      `📌 Yönetici AI Özeti (${p.state.scenario.line_code} | T+${p.state.hour}s):\n` +
      `1) Risk: Müdahalesiz durumda ${base.lost_units} koltuk kayıp ve ${fmtEur(base.net_euro)} finansal etki öngörülüyor.\n` +
      `2) En Optimum Karar: ${rec.label} -> OEE %${rec.oee}, JIS SLA %${rec.jis_sla_score}, Net ${fmtEur(rec.net_euro)}.\n` +
      `3) Ölçek Etkisi: Yıllık bazda tek hatta ${fmtEur(p.state.annualized_impact_eur)} potansiyel tasarruf.`;
  }

  // ---------- Karar Onayı (Backend + localStorage Yedek) ----------
  function getLocalDecisions() {
    try {
      return JSON.parse(localStorage.getItem("martur_decisions") || "[]");
    } catch (e) {
      return [];
    }
  }

  async function loadDecisions() {
    if (!IS_FILE_MODE) {
      try {
        const res = await fetch("/api/decisions");
        if (res.ok) {
          const data = await res.json();
          renderDecisions(data.decisions || []);
          return;
        }
      } catch (e) {}
    }
    renderDecisions(getLocalDecisions());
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

    const body = {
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
    };

    if (!IS_FILE_MODE) {
      try {
        const res = await fetch("/api/decisions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          const data = await res.json();
          $("approver-note").value = "";
          renderDecisions(data.decisions || []);
          showToast(`✅ İş Emri Oluşturuldu: ${data.decision.work_order_id}`);
          return;
        }
      } catch (e) {}
    }

    const items = getLocalDecisions();
    const rec = {
      ...body,
      work_order_id: `MF-WO-LOCAL-${String(items.length + 1).padStart(3, "0")}`,
      created_at: new Date().toLocaleString("tr-TR"),
    };
    items.unshift(rec);
    try { localStorage.setItem("martur_decisions", JSON.stringify(items.slice(0, 30))); } catch (e) {}
    $("approver-note").value = "";
    renderDecisions(items);
    showToast(`✅ İş Emri Oluşturuldu: ${rec.work_order_id}`);
  }

  async function downloadReport() {
    if (!IS_FILE_MODE) {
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
        if (res.ok) {
          const htmlText = await res.text();
          triggerDownload(htmlText);
          return;
        }
      } catch (e) {}
    }

    const p = store.lastPayload || computeLocalSimulation(store.hour || 24, store.appliedCard, store.scenarioId, store.params);
    const localHtml = `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Martur Fompak Yönetici Raporu</title>
      <style>body{font-family:Segoe UI,sans-serif;margin:32px;color:#0f172a}h1{border-bottom:3px solid #0f172a;padding-bottom:10px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#f1f5f9}</style>
      </head><body><h1>Martur Fompak | Yönetici Karar Özeti (${p.state.scenario.line_code} · T+${p.state.hour}s)</h1>
      <p><strong>AI Analizi:</strong> ${p.ai_log}</p>
      <table><tr><th>OEE</th><th>OEM JIS SLA</th><th>Kayıp Koltuk</th><th>Net Finansal Etki</th><th>Yıllık Ölçek</th></tr>
      <tr><td>%${p.state.overall_oee}</td><td>%${p.state.jis_sla_score}</td><td>${p.state.lost_units}</td><td>${fmtEur(p.state.saved_euro)}</td><td>${fmtEur(p.state.annualized_impact_eur)}</td></tr></table>
      </body></html>`;
    triggerDownload(localHtml);
  }

  function triggerDownload(htmlText) {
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

    $("btn-toggle-panel").addEventListener("click", () => {
      store.panelCollapsed = !store.panelCollapsed;
      $("ai-panel").classList.toggle("collapsed", store.panelCollapsed);
      $("btn-toggle-panel").textContent = store.panelCollapsed ? "« Bilgi Paneli" : "Paneli Gizle »";
      setTimeout(() => window.MarturScene3D.handleResize(), 250);
    });

    $("btn-theme").addEventListener("click", () => {
      store.theme = store.theme === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", store.theme);
      $("btn-theme").textContent = store.theme === "dark" ? "☀️" : "🌙";
      window.MarturScene3D.setTheme(store.theme);
      if (store.lastPayload) renderForecastChart(store.lastPayload.timeline, store.hour);
    });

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

    // Opsiyonel URL parametreleri (?scenario=...&hour=24&card=...&drawer=finance&theme=dark)
    const qp = new URLSearchParams(window.location.search);
    if (qp.get("scenario") && LOCAL_SCENARIOS[qp.get("scenario")]) {
      store.scenarioId = qp.get("scenario");
      $("scenario-select").value = store.scenarioId;
    }
    if (qp.get("hour")) {
      const h = Math.max(0, Math.min(48, parseInt(qp.get("hour"), 10) || 0));
      store.hour = h;
      $("time-slider").value = h;
    }
    if (qp.get("card")) {
      store.appliedCard = qp.get("card");
    }
    if (qp.get("theme") === "dark") {
      store.theme = "dark";
      document.documentElement.setAttribute("data-theme", "dark");
      $("btn-theme").textContent = "☀️";
      window.MarturScene3D.setTheme("dark");
    }

    loadDecisions();
    runSimulation(false).then(() => {
      if (qp.get("drawer")) {
        openDrawer(qp.get("drawer"));
      }
    });
  });
})();
