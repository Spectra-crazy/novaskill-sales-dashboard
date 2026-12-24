/* NovaSkill Sales Dashboard — Interactive State & Visualizations */

const PERIODS = {
  june: {
    key: "june",
    label: "Июнь 2026",
    short: "июнь",
    prep: "июне",
    shortCap: "Июнь",
    days: 30,
    warm: 92,
    hot: 9,
    warmDelta: "База старта",
    hotDelta: "База старта"
  },
  july: {
    key: "july",
    label: "Июль 2026",
    short: "июль",
    prep: "июле",
    shortCap: "Июль",
    days: 31,
    warm: 127,
    hot: 14,
    warmDelta: "+38% к июню",
    hotDelta: "+56% к июню"
  },
  august: {
    key: "august",
    label: "Август 2026",
    short: "август",
    prep: "августе",
    shortCap: "Август",
    days: 31,
    warm: 176,
    hot: 18,
    warmDelta: "+91% к июню",
    hotDelta: "×2,0 к июню"
  }
};

const PERIOD_ORDER = ["june", "july", "august"];

const FUNNEL_DATA = {
  warm: {
    title: "Воронка теплых контактов (на 100 обращений)",
    pill: "Итоговая CR: 7%",
    takeaway:
      "Из 100 теплых контактов 64 начинают диалог, 18 оформляют заказ и 7 полностью оплачивают за 14 дней. Главная точка потерь - переход из диалога в заказ (28%) и 65% автоответов вместо живой квалификации.",
    stages: [
      { name: "Входящие теплые контакты", pct: 100, stepNote: "База" },
      { name: "Начали диалог", pct: 64, stepNote: "64% от базы" },
      { name: "Оформили заказ или внесли деньги", pct: 18, stepNote: "28% от диалогов" },
      { name: "Полностью оплатили за 14 дней", pct: 7, stepNote: "39% от заказов" }
    ]
  },
  hot: {
    title: "Воронка горячих заявок (на 100 обращений)",
    pill: "Итоговая CR: 43%",
    takeaway:
      "Из 100 горячих заявок 82 начинают диалог, 61 доходит до заказа и 43 полностью оплачивают за 14 дней. Выделение быстрого слота (SLA до 15 мин) под горячих лидов дает самый быстрый прирост выручки.",
    stages: [
      { name: "Входящие горячие заявки", pct: 100, stepNote: "База" },
      { name: "Начали диалог", pct: 82, stepNote: "82% от базы" },
      { name: "Оформили заказ или внесли деньги", pct: 61, stepNote: "74% от диалогов" },
      { name: "Полностью оплатили за 14 дней", pct: 43, stepNote: "70% от заказов" }
    ]
  }
};

const state = {
  period: "august",
  funnel: "hot",
  shiftManagers: 7,
  loadMode: "normal" // "normal" = 48h/day (baseline from brief), "launch" = ~84h/day (peak launch illustration)
};

function fmtNum(n) {
  return Math.round(n).toLocaleString("ru-RU");
}

function fmtDec(n, digits = 1) {
  return n.toFixed(digits).replace(".", ",");
}

/* ---------- 1. Period Sync (Hero KPIs + Chart + Funnel + Calc) ---------- */

function renderPeriodBindings() {
  const p = PERIODS[state.period];
  const ratio = p.warm / p.hot;
  const monthWarm = p.warm * p.days;

  document.querySelectorAll("[data-period]").forEach((btn) => {
    const active = btn.dataset.period === state.period;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  const warmPaidDay = (p.warm * 7) / 100;
  const hotPaidDay = (p.hot * 43) / 100;
  const hotShare = (hotPaidDay / (warmPaidDay + hotPaidDay)) * 100;

  const map = {
    periodLabel: p.label,
    periodLabelShort: p.short,
    warmDay: fmtNum(p.warm),
    warmDelta: p.warmDelta,
    warmMeta: `~${fmtNum(monthWarm)} за месяц · пик запуска до 690/день`,
    hotDay: fmtNum(p.hot),
    hotDelta: p.hotDelta,
    hotMeta: `1 горячая на ${fmtDec(ratio)} теплых · пик 86/день`,
    warmDailyPaid: `~${fmtDec(warmPaidDay)} оплат / день`,
    hotDailyPaid: `~${fmtDec(hotPaidDay)} оплат / день`,
    hotPaymentShare: `${Math.round(hotShare)}%`
  };

  Object.entries(map).forEach(([key, val]) => {
    document.querySelectorAll(`[data-bind="${key}"]`).forEach((el) => {
      el.textContent = val;
    });
  });
}

/* ---------- 2. Dynamics SVG Chart ---------- */

function renderDynamicsChart() {
  const host = document.getElementById("dynamics-chart");
  if (!host) return;

  const W = 560;
  const H = 262;
  const pad = { top: 30, right: 42, bottom: 44, left: 42 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const maxWarm = 200;
  const maxHot = 25;

  const warmTicks = [0, 50, 100, 150, 200];
  const slotW = plotW / PERIOD_ORDER.length;

  let gridSvg = `
    <text x="${pad.left}" y="${pad.top - 13}" text-anchor="start" font-size="11" font-weight="600" fill="#585b62">Теплые / день</text>
    <text x="${W - pad.right}" y="${pad.top - 13}" text-anchor="end" font-size="11" font-weight="600" fill="#9a693b">Горячие / день</text>
  `;

  warmTicks.forEach((val, idx) => {
    const y = pad.top + plotH - (val / maxWarm) * plotH;
    const hotTick = idx * 6.25;
    const hotLabel = idx % 2 === 0 ? String(Math.round(hotTick)) : "";
    gridSvg += `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}"
        stroke="rgba(21,22,24,0.08)" stroke-width="1" ${val === 0 ? "" : 'stroke-dasharray="3 4"'} />
      <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end"
        font-size="11" fill="#84878f">${val}</text>
      ${hotLabel ? `<text x="${W - pad.right + 8}" y="${(y + 4).toFixed(1)}" text-anchor="start" font-size="11" fill="#9a693b">${hotLabel}</text>` : ""}
    `;
  });

  // Smooth walnut line for hot applications on right axis (0..25)
  const hotCoords = PERIOD_ORDER.map((key, idx) => {
    const p = PERIODS[key];
    const cx = pad.left + slotW * idx + slotW / 2 + 28;
    const cy = pad.top + plotH - (p.hot / maxHot) * plotH;
    return { key, p, cx, cy };
  });

  const hotLinePoints = hotCoords.map((pt) => `${pt.cx.toFixed(1)},${pt.cy.toFixed(1)}`).join(" ");

  let barsSvg = "";
  PERIOD_ORDER.forEach((key, idx) => {
    const p = PERIODS[key];
    const isActive = key === state.period;
    const center = pad.left + slotW * idx + slotW / 2;

    const warmW = 48;
    const warmX = center - 46;
    const warmH = (p.warm / maxWarm) * plotH;
    const warmY = pad.top + plotH - warmH;

    const bgRect = isActive
      ? `<rect x="${(pad.left + slotW * idx + 10).toFixed(1)}" y="${pad.top - 6}"
           width="${(slotW - 20).toFixed(1)}" height="${plotH + 42}" rx="14"
           fill="rgba(154,105,59,0.075)" stroke="rgba(154,105,59,0.22)" stroke-width="1" />`
      : "";

    const warmFill = isActive ? "#151618" : "#cbc8c0";
    const labelFill = isActive ? "#151618" : "#84878f";
    const labelWeight = isActive ? "700" : "500";

    barsSvg += `
      <g class="chart-bar-group" data-chart-period="${key}" tabindex="0" role="button" aria-label="Выбрать период ${p.shortCap}: ${p.warm} теплых, ${p.hot} горячих">
        ${bgRect}
        <rect x="${warmX.toFixed(1)}" y="${warmY.toFixed(1)}" width="${warmW}" height="${warmH.toFixed(1)}" rx="9" fill="${warmFill}" />
        <text x="${(warmX + warmW / 2).toFixed(1)}" y="${(warmY - 8).toFixed(1)}" text-anchor="middle"
          font-size="13" font-weight="700" fill="${isActive ? "#151618" : "#585b62"}">${p.warm}</text>
        <text x="${center.toFixed(1)}" y="${(pad.top + plotH + 24).toFixed(1)}" text-anchor="middle"
          font-size="13" font-weight="${labelWeight}" fill="${labelFill}">${p.shortCap}</text>
      </g>
    `;
  });

  const hotDotsSvg = hotCoords
    .map(({ key, p, cx, cy }) => {
      const isActive = key === state.period;
      return `
        <g class="chart-bar-group" data-chart-period="${key}">
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isActive ? 7.5 : 5.5}"
            fill="${isActive ? "#9a693b" : "#ffffff"}" stroke="#9a693b" stroke-width="2.5" />
          <rect x="${(cx - 14).toFixed(1)}" y="${(cy - 28).toFixed(1)}" width="28" height="18" rx="6"
            fill="${isActive ? "#9a693b" : "#f5eee6"}" />
          <text x="${cx.toFixed(1)}" y="${(cy - 15).toFixed(1)}" text-anchor="middle"
            font-size="11.5" font-weight="700" fill="${isActive ? "#ffffff" : "#7a5029"}">${p.hot}</text>
        </g>
      `;
    })
    .join("");

  host.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      ${gridSvg}
      ${barsSvg}
      <polyline points="${hotLinePoints}" fill="none" stroke="#9a693b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      ${hotDotsSvg}
    </svg>
  `;

  host.querySelectorAll("[data-chart-period]").forEach((group) => {
    const pick = () => {
      state.period = group.dataset.chartPeriod;
      renderAll();
    };
    group.addEventListener("click", pick);
    group.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pick();
      }
    });
  });
}

/* ---------- 3. Interactive Conversion Funnel ---------- */

function renderFunnel() {
  const p = PERIODS[state.period];
  const container = document.getElementById("funnel-stages");
  const titleEl = document.getElementById("funnel-card-title");
  const subEl = document.getElementById("funnel-card-sub");
  const pillEl = document.getElementById("funnel-cr-pill");
  const takeawayEl = document.getElementById("funnel-takeaway");

  document.querySelectorAll("[data-funnel]").forEach((btn) => {
    const active = btn.dataset.funnel === state.funnel;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  if (state.funnel === "compare") {
    titleEl.textContent = "Сравнение воронок: теплые контакты vs горячие заявки";
    subEl.textContent = `На 100 обращений · в ${p.prep} поток ${p.warm} теплых и ${p.hot} горячих в день`;
    pillEl.textContent = "Разница в оплате: ×6,1";
    takeawayEl.textContent =
      "На каждом этапе горячие заявки конвертируются значительно лучше: в заказ доходят 61% против 18%, в полную оплату - 43% против 7%. Разделение очереди и быстрый ответ горячим лидам напрямую поднимают выручку.";

    container.innerHTML = FUNNEL_DATA.hot.stages
      .map((hotStage, idx) => {
        const warmStage = FUNNEL_DATA.warm.stages[idx];
        return `
          <div class="funnel-stage">
            <div class="funnel-stage__head">
              <span class="funnel-stage__name">${hotStage.name}</span>
            </div>
            <div class="funnel-compare-bars">
              <div class="funnel-compare-row">
                <span>Горячие</span>
                <div class="funnel-compare-track">
                  <div class="funnel-compare-fill funnel-bar-fill--hot" style="width: ${hotStage.pct}%"></div>
                </div>
                <strong>${hotStage.pct}%</strong>
              </div>
              <div class="funnel-compare-row">
                <span>Теплые</span>
                <div class="funnel-compare-track">
                  <div class="funnel-compare-fill funnel-bar-fill--warm" style="width: ${warmStage.pct}%"></div>
                </div>
                <strong>${warmStage.pct}%</strong>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
    return;
  }

  const data = FUNNEL_DATA[state.funnel];
  const dailyBase = state.funnel === "hot" ? p.hot : p.warm;
  const unitWord = state.funnel === "hot" ? "горячих" : "теплых";
  const barClass = state.funnel === "hot" ? "funnel-bar-fill--hot" : "funnel-bar-fill--warm";

  titleEl.textContent = data.title;
  subEl.textContent = `Дневной объем для выбранного периода (${p.shortCap}): ${dailyBase} ${unitWord}/день`;
  pillEl.textContent = data.pill;
  takeawayEl.textContent = data.takeaway;

  container.innerHTML = data.stages
    .map((stage) => {
      const dailyEst = (dailyBase * stage.pct) / 100;
      const dailyLabel = stage.pct === 100 ? `${dailyBase} / день` : `~${fmtDec(dailyEst)} / день`;
      return `
        <div class="funnel-stage">
          <div class="funnel-stage__head">
            <span class="funnel-stage__name">${stage.name}</span>
            <span class="funnel-stage__nums">
              <span class="funnel-stage__day">${dailyLabel} · ${stage.stepNote}</span>
              <span class="funnel-stage__pct">${stage.pct}%</span>
            </span>
          </div>
          <div class="funnel-bar-track">
            <div class="funnel-bar-fill ${barClass}" style="width: ${stage.pct}%">
              ${stage.pct >= 16 ? `${stage.pct} из 100` : `${stage.pct}`}
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

/* ---------- 4. Interactive Shift & Headcount Calculator ---------- */

function renderCalculator() {
  const n = state.shiftManagers;
  const p = PERIODS[state.period];
  const demandHours = state.loadMode === "launch" ? 84 : 48;
  const hoursPerShiftNorm = 7;

  const capacity = n * hoursPerShiftNorm;
  const delta = capacity - demandHours;
  const hoursPerManager = demandHours / n;
  const utilPct = Math.round((hoursPerManager / hoursPerShiftNorm) * 100);

  // Required total headcount for maintaining N managers per shift 7 days/week (+20% reserve)
  const headcount52 = Math.ceil((n * 7) / 5);
  const headcountReserve = Math.ceil(((n * 7) / 5) * 1.2);

  document.getElementById("shift-value").textContent = String(n);
  document.getElementById("shift-slider").value = String(n);

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.classList.toggle("is-active", Number(btn.dataset.shift) === n);
  });

  document.querySelectorAll("[data-load-mode]").forEach((btn) => {
    const active = btn.dataset.loadMode === state.loadMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  document.getElementById("load-mode-note").textContent =
    state.loadMode === "launch"
      ? "*Иллюстративный режим дня живого запуска (~84 ч нагрузки при потоке 420 контактов): показывает, зачем на 2-дневные пики нужен гибридный буфер."
      : "Базовый расчет по условию: 48 полезных часов в день, норма 7 полезных часов на менеджера.";

  // Determine status: Дефицит / Баланс / Резерв
  let status = "balance";
  let statusTitle = "Баланс";
  let statusDesc = "";
  let fillColor = "var(--pine)";

  if (delta < 0) {
    status = "deficit";
    statusTitle = "Дефицит";
    fillColor = "var(--alert)";
    statusDesc = `Не хватает ${Math.abs(delta)} ч/день: каждому менеджеру приходится брать ${fmtDec(hoursPerManager)} ч при норме 7,0 ч. Очередь копится и переходит на следующий день.`;
  } else if (delta <= 10) {
    status = "balance";
    statusTitle = "Баланс";
    fillColor = "var(--pine)";
    statusDesc = `Потребность ${demandHours} ч/день закрыта полностью с аккуратным запасом +${delta} ч. Нагрузка ${fmtDec(hoursPerManager)} ч/чел. укладывается в норму без переработок.`;
  } else {
    status = "reserve";
    statusTitle = "Резерв";
    fillColor = "var(--amber)";
    statusDesc =
      n >= 11 && state.loadMode === "normal"
        ? `Высокий запас +${delta} ч/день (загрузка всего ${utilPct}%). В спокойные дни возникает риск простоя ФОТ - такой состав выгоден только в дни запусков.`
        : `Комфортный запас +${delta} ч/день (загрузка ${utilPct}%): команда спокойно держит вечерний пик 18:30-22:30, болезни и локальные всплески заявок.`;
  }

  const banner = document.getElementById("calc-status-banner");
  banner.dataset.status = status;
  document.getElementById("calc-status-title").textContent = statusTitle;
  document.getElementById("calc-status-desc").textContent = statusDesc;

  // Gauge fill: 100% load sits at 70% of track width (max 143% = full bar)
  const gaugeWidth = Math.min(100, Math.max(12, Math.round((utilPct / 143) * 100)));
  const fillEl = document.getElementById("calc-gauge-fill");
  fillEl.style.width = `${gaugeWidth}%`;
  fillEl.style.background = fillColor;

  document.getElementById("calc-util-pct").textContent = `${utilPct}% от нормы (${fmtDec(hoursPerManager)} ч из 7,0 ч)`;
  document.getElementById("calc-hours-per").textContent = `${fmtDec(hoursPerManager)} ч/день`;

  const deltaSign = delta >= 0 ? `+${delta}` : `${delta}`;
  document.getElementById("calc-capacity").textContent = `${capacity} ч (${deltaSign} ч)`;

  const warmDay = state.loadMode === "launch" ? 420 : p.warm;
  const hotDay = state.loadMode === "launch" ? 86 : p.hot;
  document.getElementById("calc-leads-per").textContent = `${Math.round(warmDay / n)} тепл. + ${fmtDec(hotDay / n)} гор.`;
  document.getElementById("calc-headcount").textContent = `${headcount52} · ${headcountReserve} чел.`;
}

/* ---------- 5. Recommendation Modal ---------- */

function setupModal() {
  const backdrop = document.getElementById("recommendation-modal");
  const closeBtn = document.getElementById("modal-close");
  const okBtn = document.getElementById("modal-ok");
  const toCalcLink = document.getElementById("modal-to-calc");
  let lastTrigger = null;

  const openModal = (trigger) => {
    lastTrigger = trigger || document.activeElement;
    backdrop.hidden = false;
    document.body.classList.add("modal-open");
    closeBtn.focus();
  };

  const closeModal = () => {
    backdrop.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  };

  document.querySelectorAll("[data-open-recommendation]").forEach((btn) => {
    btn.addEventListener("click", () => openModal(btn));
  });

  closeBtn.addEventListener("click", closeModal);
  okBtn.addEventListener("click", closeModal);
  toCalcLink.addEventListener("click", closeModal);

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !backdrop.hidden) {
      closeModal();
    }
  });
}

/* ---------- Boot ---------- */

function renderAll() {
  renderPeriodBindings();
  renderDynamicsChart();
  renderFunnel();
  renderCalculator();
}

function init() {
  document.querySelectorAll("[data-period]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.period = btn.dataset.period;
      renderAll();
    });
  });

  document.querySelectorAll("[data-funnel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.funnel = btn.dataset.funnel;
      renderFunnel();
    });
  });

  const slider = document.getElementById("shift-slider");
  slider.addEventListener("input", (e) => {
    state.shiftManagers = Number(e.target.value);
    renderCalculator();
  });

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.shiftManagers = Number(btn.dataset.shift);
      renderCalculator();
    });
  });

  document.querySelectorAll("[data-load-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.loadMode = btn.dataset.loadMode;
      renderCalculator();
    });
  });

  setupModal();
  renderAll();
}

document.addEventListener("DOMContentLoaded", init);
