/* NovaSkill Sales Report — Interactive Logic (Fractal + Apple + Plausible) */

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
    warmDelta: "база старта",
    hotDelta: "база старта"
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
    warmDelta: "↗ +38%",
    hotDelta: "↗ +56%"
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
    warmDelta: "↗ +91%",
    hotDelta: "×2,0 к июню"
  }
};

const PERIOD_ORDER = ["june", "july", "august"];

const FUNNEL_DATA = {
  warm: {
    note:
      "Из 100 теплых контактов 64 начинают диалог, 18 оформляют заказ и 7 оплачивают полностью. Основные потери происходят при переходе в заказ (28%) и из-за 65% автоответов.",
    stages: [
      { name: "Входящие теплые контакты", pct: 100, step: "база" },
      { name: "Начали диалог", pct: 64, step: "64% от базы" },
      { name: "Оформили заказ или внесли деньги", pct: 18, step: "28% от диалогов" },
      { name: "Полностью оплатили за 14 дней", pct: 7, step: "39% от заказов" }
    ]
  },
  hot: {
    note:
      "Из 100 горячих заявок 82 начинают диалог, 61 оформляет заказ и 43 оплачивают полностью. Перевод горячих на живой ответ до 15 минут дает самый быстрый эффект.",
    stages: [
      { name: "Входящие горячие заявки", pct: 100, step: "база" },
      { name: "Начали диалог", pct: 82, step: "82% от базы" },
      { name: "Оформили заказ или внесли деньги", pct: 61, step: "74% от диалогов" },
      { name: "Полностью оплатили за 14 дней", pct: 43, step: "70% от заказов" }
    ]
  }
};

const state = {
  period: "august",
  funnel: "hot",
  shiftManagers: 7,
  loadMode: "normal"
};

function fmtNum(n) {
  return Math.round(n).toLocaleString("ru-RU");
}

function fmtDec(n, digits = 1) {
  return n.toFixed(digits).replace(".", ",");
}

/* ---------- 1. Period Sync ---------- */

function renderPeriod() {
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
  const hotShare = Math.round((hotPaidDay / (warmPaidDay + hotPaidDay)) * 100);

  const bindings = {
    periodLabel: p.label,
    periodLabelShort: p.short,
    warmDay: fmtNum(p.warm),
    warmDelta: p.warmDelta,
    warmMeta: `~${fmtNum(monthWarm)} за месяц · пик до 690`,
    hotDay: fmtNum(p.hot),
    hotDelta: p.hotDelta,
    hotMeta: `1 на ${fmtDec(ratio)} теплых · пик 86`,
    warmDailyPaid: `~${fmtDec(warmPaidDay)} / день`,
    hotDailyPaid: `~${fmtDec(hotPaidDay)} / день`,
    hotPaymentShare: `${hotShare}%`
  };

  Object.entries(bindings).forEach(([key, val]) => {
    document.querySelectorAll(`[data-bind="${key}"]`).forEach((el) => {
      el.textContent = val;
    });
  });
}

/* ---------- 2. Sharp Swiss/Plausible SVG Combo Chart ---------- */

function renderChart() {
  const host = document.getElementById("dynamics-chart");
  if (!host) return;

  const W = 560;
  const H = 266;
  const pad = { top: 30, right: 38, bottom: 38, left: 38 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const maxWarm = 200;
  const maxHot = 25;
  const slotW = plotW / PERIOD_ORDER.length;

  let grid = `
    <text x="${pad.left}" y="${pad.top - 13}" text-anchor="start" font-size="11" font-weight="600" fill="#626266">Теплые / день</text>
    <text x="${W - pad.right}" y="${pad.top - 13}" text-anchor="end" font-size="11" font-weight="600" fill="#9a6332">Горячие / день</text>
  `;

  [0, 50, 100, 150, 200].forEach((val, idx) => {
    const y = pad.top + plotH - (val / maxWarm) * plotH;
    const hotVal = idx % 2 === 0 ? String(Math.round(idx * 6.25)) : "";
    grid += `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}"
        stroke="${val === 0 ? "#111111" : "#ebebeb"}" stroke-width="1" />
      <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#8b8b90">${val}</text>
      ${hotVal ? `<text x="${W - pad.right + 8}" y="${(y + 4).toFixed(1)}" text-anchor="start" font-size="11" fill="#9a6332">${hotVal}</text>` : ""}
    `;
  });

  const hotPts = PERIOD_ORDER.map((key, idx) => {
    const p = PERIODS[key];
    const cx = pad.left + slotW * idx + slotW / 2 + 28;
    const cy = pad.top + plotH - (p.hot / maxHot) * plotH;
    return { key, p, cx, cy };
  });

  const polyline = hotPts.map((pt) => `${pt.cx.toFixed(1)},${pt.cy.toFixed(1)}`).join(" ");

  let bars = "";
  PERIOD_ORDER.forEach((key, idx) => {
    const p = PERIODS[key];
    const active = key === state.period;
    const center = pad.left + slotW * idx + slotW / 2;
    const barW = 44;
    const barX = center - 44;
    const barH = (p.warm / maxWarm) * plotH;
    const barY = pad.top + plotH - barH;

    const colHighlight = active
      ? `<rect x="${(pad.left + slotW * idx + 6).toFixed(1)}" y="${pad.top}"
           width="${(slotW - 12).toFixed(1)}" height="${plotH}" fill="#fafafa" />`
      : "";

    bars += `
      <g class="chart-col" data-chart-period="${key}" tabindex="0" role="button" aria-label="${p.shortCap}: ${p.warm} теплых, ${p.hot} горячих">
        ${colHighlight}
        <rect x="${barX.toFixed(1)}" y="${barY.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}"
          fill="${active ? "#0f0f10" : "#d4d4d4"}" />
        <text x="${(barX + barW / 2).toFixed(1)}" y="${(barY - 8).toFixed(1)}" text-anchor="middle"
          font-size="12.5" font-weight="${active ? "700" : "500"}" fill="${active ? "#0f0f10" : "#626266"}">${p.warm}</text>
        <text x="${center.toFixed(1)}" y="${(pad.top + plotH + 22).toFixed(1)}" text-anchor="middle"
          font-size="12.5" font-weight="${active ? "700" : "500"}" fill="${active ? "#0f0f10" : "#8b8b90"}">${p.shortCap}</text>
        ${active ? `<line x1="${(center - 22).toFixed(1)}" y1="${(pad.top + plotH + 28).toFixed(1)}" x2="${(center + 22).toFixed(1)}" y2="${(pad.top + plotH + 28).toFixed(1)}" stroke="#0f0f10" stroke-width="2" />` : ""}
      </g>
    `;
  });

  const markers = hotPts
    .map(({ key, p, cx, cy }) => {
      const active = key === state.period;
      return `
        <g class="chart-col" data-chart-period="${key}">
          <rect x="${(cx - (active ? 5 : 4)).toFixed(1)}" y="${(cy - (active ? 5 : 4)).toFixed(1)}"
            width="${active ? 10 : 8}" height="${active ? 10 : 8}"
            fill="${active ? "#9a6332" : "#ffffff"}" stroke="#9a6332" stroke-width="2" />
          <text x="${cx.toFixed(1)}" y="${(cy - 12).toFixed(1)}" text-anchor="middle"
            font-size="12" font-weight="${active ? "700" : "600"}" fill="#9a6332">${p.hot}</text>
        </g>
      `;
    })
    .join("");

  host.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      ${grid}
      ${bars}
      <polyline points="${polyline}" fill="none" stroke="#9a6332" stroke-width="2" />
      ${markers}
    </svg>
  `;

  host.querySelectorAll("[data-chart-period]").forEach((node) => {
    const pick = () => {
      state.period = node.dataset.chartPeriod;
      renderAll();
    };
    node.addEventListener("click", pick);
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pick();
      }
    });
  });
}

/* ---------- 3. Plausible Row-Fill Funnel ---------- */

function renderFunnel() {
  const p = PERIODS[state.period];
  const host = document.getElementById("funnel-rows");
  const metaEl = document.getElementById("funnel-meta");
  const noteEl = document.getElementById("funnel-note");

  document.querySelectorAll("[data-funnel]").forEach((btn) => {
    const active = btn.dataset.funnel === state.funnel;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  if (state.funnel === "compare") {
    metaEl.textContent = `Сравнение на 100 обращений · в ${p.prep} ${p.warm} теплых и ${p.hot} горячих/день`;
    noteEl.textContent =
      "Горячие заявки превосходят теплые на каждом шаге: 82% против 64% в диалоге, 61% против 18% в заказе и 43% против 7% в полной оплате (разница ×6,1).";

    host.innerHTML = FUNNEL_DATA.hot.stages
      .map((hotStage, idx) => {
        const warmStage = FUNNEL_DATA.warm.stages[idx];
        return `
          <div class="compare-stage">
            <div class="compare-stage__name">${hotStage.name}</div>
            <div class="compare-pair">
              <div class="compare-line">
                <span>Горячие</span>
                <div class="compare-track"><div class="compare-fill compare-fill--hot" style="width: ${hotStage.pct}%"></div></div>
                <strong class="accent-text">${hotStage.pct}%</strong>
              </div>
              <div class="compare-line">
                <span>Теплые</span>
                <div class="compare-track"><div class="compare-fill compare-fill--warm" style="width: ${warmStage.pct}%"></div></div>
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
  const isHot = state.funnel === "hot";
  const dailyBase = isHot ? p.hot : p.warm;
  const fillClass = isHot ? "bar-table__fill--accent" : "bar-table__fill--ink";
  const valClass = isHot ? "accent-text" : "";

  metaEl.textContent = `На 100 обращений · в ${p.prep} ${dailyBase} ${isHot ? "горячих" : "теплых"}/день`;
  noteEl.textContent = data.note;

  host.innerHTML = data.stages
    .map((stage) => {
      const est = stage.pct === 100 ? `${dailyBase}/день` : `~${fmtDec((dailyBase * stage.pct) / 100)}/день`;
      return `
        <div class="bar-table__row">
          <div class="bar-table__fill ${fillClass}" style="width: ${stage.pct}%"></div>
          <span class="bar-table__label">${stage.name}</span>
          <span class="bar-table__right">
            <span class="bar-table__meta">${est} · ${stage.step}</span>
            <strong class="bar-table__val ${valClass}">${stage.pct}%</strong>
          </span>
        </div>
      `;
    })
    .join("");
}

/* ---------- 4. Shift Load & Headcount Calculator ---------- */

function renderCalculator() {
  const n = state.shiftManagers;
  const p = PERIODS[state.period];
  const demand = state.loadMode === "launch" ? 84 : 48;
  const norm = 7;

  const cap = n * norm;
  const delta = cap - demand;
  const hrsPer = demand / n;
  const utilPct = Math.round((hrsPer / norm) * 100);

  const hc52 = Math.ceil((n * 7) / 5);
  const hcRes = Math.ceil(((n * 7) / 5) * 1.2);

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
      ? "*Иллюстративный режим дня живого запуска (~84 ч нагрузки при 420 контактах): показывает, зачем на 2-дневные пики нужен гибридный буфер."
      : "Базовый расчет по условию: 48 полезных часов в день при норме 7 ч на менеджера.";

  let status = "balance";
  let title = "Баланс";
  let desc = "";
  let barColor = "var(--ok)";

  if (delta < 0) {
    status = "deficit";
    title = "Дефицит";
    barColor = "var(--alert)";
    desc = `Не хватает ${Math.abs(delta)} ч/день: нагрузка ${fmtDec(hrsPer)} ч на человека превышает норму 7 ч, лиды переходят на следующий день.`;
  } else if (delta <= 10) {
    status = "balance";
    title = "Баланс";
    barColor = "var(--ok)";
    desc = `Потребность ${demand} ч закрыта с запасом +${delta} ч. Нагрузка ${fmtDec(hrsPer)} ч на человека укладывается в 7-часовую норму.`;
  } else {
    status = "reserve";
    title = "Резерв";
    barColor = "var(--accent)";
    desc =
      n >= 11 && state.loadMode === "normal"
        ? `Запас +${delta} ч/день (загрузка ${utilPct}%). В обычные дни возникает простой ФОТ: такой состав нужен только на пик запуска.`
        : `Запас +${delta} ч/день (загрузка ${utilPct}%): команда спокойно держит вечерний пик 18:30-22:30, отпуска и локальные всплески.`;
  }

  const strip = document.getElementById("calc-status-strip");
  strip.dataset.status = status;
  document.getElementById("calc-status-title").textContent = title;
  document.getElementById("calc-status-desc").textContent = desc;
  document.getElementById("calc-util-short").textContent = `${utilPct}% от нормы`;

  const fillEl = document.getElementById("calc-util-fill");
  fillEl.style.width = `${Math.min(100, Math.max(8, Math.round((utilPct / 143) * 100)))}%`;
  fillEl.style.background = barColor;

  document.getElementById("calc-hours-per").textContent = `${fmtDec(hrsPer)} ч / день`;
  document.getElementById("calc-capacity").textContent = `${cap} ч (${delta >= 0 ? "+" : ""}${delta} ч)`;

  const warmDay = state.loadMode === "launch" ? 420 : p.warm;
  const hotDay = state.loadMode === "launch" ? 86 : p.hot;
  document.getElementById("calc-leads-per").textContent = `${Math.round(warmDay / n)} тепл. + ${fmtDec(hotDay / n)} гор.`;
  document.getElementById("calc-headcount").textContent = `${hc52} · ${hcRes} чел.`;
}

/* ---------- 5. Modal ---------- */

function setupModal() {
  const backdrop = document.getElementById("recommendation-modal");
  const closeBtn = document.getElementById("modal-close");
  const okBtn = document.getElementById("modal-ok");
  const toCalc = document.getElementById("modal-to-calc");
  let trigger = null;

  const open = (el) => {
    trigger = el || document.activeElement;
    backdrop.hidden = false;
    document.body.classList.add("modal-open");
    closeBtn.focus();
  };

  const close = () => {
    backdrop.hidden = true;
    document.body.classList.remove("modal-open");
    if (trigger && typeof trigger.focus === "function") trigger.focus();
  };

  document.querySelectorAll("[data-open-recommendation]").forEach((btn) => {
    btn.addEventListener("click", () => open(btn));
  });
  closeBtn.addEventListener("click", close);
  okBtn.addEventListener("click", close);
  toCalc.addEventListener("click", close);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !backdrop.hidden) close();
  });
}

function renderAll() {
  renderPeriod();
  renderChart();
  renderFunnel();
  renderCalculator();
}

document.addEventListener("DOMContentLoaded", () => {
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

  document.getElementById("shift-slider").addEventListener("input", (e) => {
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
});
