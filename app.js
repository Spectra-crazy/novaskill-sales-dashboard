/* NovaSkill — Clean Interactive Logic */

const PERIODS = {
  june: { key: "june", name: "Июнь", warm: 92, hot: 9, ratio: "10,2" },
  july: { key: "july", name: "Июль", warm: 127, hot: 14, ratio: "9,1" },
  august: { key: "august", name: "Август", warm: 176, hot: 18, ratio: "9,8" }
};

const ORDER = ["june", "july", "august"];

const FUNNELS = {
  hot: {
    highlight: "43 из 100",
    desc: "горячих заявок доходят до полной оплаты за 14 дней (у теплых контактов этот показатель составляет 7 из 100, в 6,1 раза ниже).",
    steps: [
      { label: "Начали диалог с менеджером", pct: 82 },
      { label: "Оформили заказ или внесли деньги", pct: 61 },
      { label: "Полностью оплатили за 14 дней", pct: 43 }
    ]
  },
  warm: {
    highlight: "7 из 100",
    desc: "теплых контактов доходят до полной оплаты за 14 дней (у горячих заявок этот показатель составляет 43 из 100, в 6,1 раза выше).",
    steps: [
      { label: "Начали диалог с менеджером", pct: 64 },
      { label: "Оформили заказ или внесли деньги", pct: 18 },
      { label: "Полностью оплатили за 14 дней", pct: 7 }
    ]
  }
};

const state = {
  period: "august",
  funnel: "hot",
  shift: 7
};

function fmtDec(n) {
  return n.toFixed(1).replace(".", ",");
}

function pluralPeople(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} человека`;
  return `${n} человек`;
}

function pluralHot(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} горячая заявка`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} горячие заявки`;
  return `${n} горячих заявок`;
}

function renderPeriod() {
  const p = PERIODS[state.period];

  document.querySelectorAll("[data-period]").forEach((btn) => {
    const active = btn.dataset.period === state.period;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  document.querySelector('[data-bind="warmDay"]').textContent = String(p.warm);
  document.querySelector('[data-bind="hotDay"]').textContent = String(p.hot);
  document.querySelector('[data-bind="ratio"]').textContent = p.ratio;

  const host = document.getElementById("month-bars");
  const maxWarm = 176;

  host.innerHTML = ORDER.map((key) => {
    const item = PERIODS[key];
    const active = key === state.period;
    const h = Math.round((item.warm / maxWarm) * 116);
    return `
      <button type="button" class="mbar ${active ? "is-active" : ""}" data-bar-period="${key}" aria-pressed="${active}">
        <span class="mbar__val">${item.warm}</span>
        <span class="mbar__col" style="height: ${h}px"></span>
        <span class="mbar__name">${item.name}</span>
        <span class="mbar__hot">${pluralHot(item.hot)}</span>
      </button>
    `;
  }).join("");

  host.querySelectorAll("[data-bar-period]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.period = btn.dataset.barPeriod;
      renderPeriod();
    });
  });
}

function renderFunnel() {
  const data = FUNNELS[state.funnel];
  const isHot = state.funnel === "hot";

  document.querySelectorAll("[data-funnel]").forEach((btn) => {
    const active = btn.dataset.funnel === state.funnel;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  document.getElementById("funnel-bars").innerHTML = data.steps
    .map(
      (s) => `
      <div class="fbar">
        <div class="fbar__top">
          <span>${s.label}</span>
          <strong class="${isHot ? "is-accent" : ""}">${s.pct}%</strong>
        </div>
        <div class="fbar__track">
          <div class="fbar__fill ${isHot ? "is-hot" : ""}" style="width: ${s.pct}%"></div>
        </div>
      </div>
    `
    )
    .join("");

  document.getElementById("funnel-highlight").textContent = data.highlight;
  document.getElementById("funnel-desc").textContent = data.desc;
}

function renderCalc() {
  const n = state.shift;
  const demand = 48;
  const norm = 7;

  const cap = n * norm;
  const delta = cap - demand;
  const hrs = demand / n;

  const hc52 = Math.ceil((n * 7) / 5);
  const hcRes = Math.ceil(((n * 7) / 5) * 1.2);

  document.getElementById("shift-value").textContent = String(n);
  document.getElementById("shift-slider").value = String(n);

  document.querySelectorAll(".preset").forEach((btn) => {
    btn.classList.toggle("is-active", Number(btn.dataset.shift) === n);
  });

  let status = "balance";
  let title = "Баланс";
  let desc = `Смена полностью закрывает 48 часов потока с запасом +${delta} ч в день. Каждый менеджер работает в пределах 7-часовой нормы без перегруза.`;
  let deltaLabel = "Запас времени смены";

  if (delta < 0) {
    status = "deficit";
    title = "Дефицит";
    deltaLabel = "Нехватка времени";
    desc = `Смене не хватает ${Math.abs(delta)} ч полезной работы в день. Нагрузка выше 7 часов на менеджера, поэтому часть обращений переносится на следующий день.`;
  } else if (delta > 10) {
    status = "reserve";
    title = "Резерв";
    deltaLabel = "Запас времени смены";
    desc = `Запас мощности +${delta} ч в день позволяет спокойно проходить вечерний пик, болезни и всплески заявок, но в обычные дни часть смены будет недозагружена.`;
  }

  document.getElementById("calc-status").dataset.status = status;
  document.getElementById("calc-status-title").textContent = title;
  document.getElementById("calc-status-desc").textContent = desc;
  document.getElementById("calc-hours").textContent = `${fmtDec(hrs)} ч / день`;
  document.getElementById("calc-delta-label").textContent = deltaLabel;
  document.getElementById("calc-delta").textContent = `${delta >= 0 ? "+" : ""}${delta} ч`;
  document.getElementById("calc-cap").textContent = `${cap} ч смены при потребности ${demand} ч`;
  document.getElementById("calc-hc").textContent = pluralPeople(hc52);
  document.getElementById("calc-hc-res").textContent = `с резервом: ${pluralPeople(hcRes)}`;
}

function setupModal() {
  const backdrop = document.getElementById("recommendation-modal");
  const closeBtn = document.getElementById("modal-close");
  const okBtn = document.getElementById("modal-ok");
  const toStaff = document.getElementById("modal-to-staff");
  let lastTrigger = null;

  const open = (el) => {
    lastTrigger = el || document.activeElement;
    backdrop.hidden = false;
    document.body.classList.add("modal-open");
    closeBtn.focus();
  };

  const close = () => {
    backdrop.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
  };

  document.querySelectorAll("[data-open-recommendation]").forEach((btn) => {
    btn.addEventListener("click", () => open(btn));
  });

  closeBtn.addEventListener("click", close);
  okBtn.addEventListener("click", close);
  toStaff.addEventListener("click", close);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !backdrop.hidden) close();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-period]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.period = btn.dataset.period;
      renderPeriod();
    });
  });

  document.querySelectorAll("[data-funnel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.funnel = btn.dataset.funnel;
      renderFunnel();
    });
  });

  document.getElementById("shift-slider").addEventListener("input", (e) => {
    state.shift = Number(e.target.value);
    renderCalc();
  });

  document.querySelectorAll(".preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.shift = Number(btn.dataset.shift);
      renderCalc();
    });
  });

  setupModal();
  renderPeriod();
  renderFunnel();
  renderCalc();
});
