import { auth, db } from "./firebase-init.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  ref,
  push,
  set,
  update,
  onValue,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// ---------- UTILITIES ----------

function parseNumber(value) {
  if (value === null || value === undefined) return NaN;
  const cleaned = String(value).trim();
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  return Number.isNaN(num) ? NaN : num;
}

function americanToDecimal(a) {
  a = Number(a);
  if (!Number.isFinite(a) || a === 0) return NaN;
  if (a > 0) return a / 100 + 1;
  return 100 / Math.abs(a) + 1;
}

function decimalToAmerican(d) {
  d = Number(d);
  if (!(d > 1)) return NaN;
  if (d >= 2) return Math.round((d - 1) * 100);
  return -Math.round(100 / (d - 1));
}

function parseOddsInput(str, format) {
  if (!str) return NaN;
  const cleaned = String(str).replace(/[^0-9.+-]/g, "");
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  if (Number.isNaN(num)) return NaN;
  if (format === "american") {
    return americanToDecimal(num);
  }
  return num;
}

function toCurrency(val) {
  if (!Number.isFinite(val)) return "–";
  const sign = val < 0 ? "-" : "";
  const abs = Math.abs(val);
  return sign + "$" + abs.toFixed(2);
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function setClass(el, base, val) {
  if (!el) return;
  let cls = base;
  if (val > 0.0001) cls += " value-pos";
  else if (val < -0.0001) cls += " value-neg";
  el.className = cls;
}

// ---------- AUTH UI ----------

const loginBtn = document.getElementById("login-btn");
const logoutBtn = document.getElementById("logout-btn");
const authModal = document.getElementById("auth-modal");
const authModalClose = document.getElementById("auth-modal-close");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authSignupBtn = document.getElementById("auth-signup-btn");
const authLoginBtn = document.getElementById("auth-login-btn");
const authError = document.getElementById("auth-error");
const userEmailEl = document.getElementById("user-email");
const heroGetStarted = document.getElementById("hero-get-started");

function openAuthModal() {
  if (authModal) authModal.style.display = "flex";
  if (authError) authError.textContent = "";
}

function closeAuthModal() {
  if (authModal) authModal.style.display = "none";
}

if (loginBtn) {
  loginBtn.addEventListener("click", openAuthModal);
}
if (heroGetStarted) {
  heroGetStarted.addEventListener("click", openAuthModal);
}
if (authModalClose) {
  authModalClose.addEventListener("click", closeAuthModal);
}

if (authSignupBtn) {
  authSignupBtn.addEventListener("click", async () => {
    if (!authEmail || !authPassword || !authError) return;
    authError.textContent = "";
    try {
      await createUserWithEmailAndPassword(
        auth,
        authEmail.value.trim(),
        authPassword.value.trim()
      );
      closeAuthModal();
    } catch (err) {
      authError.textContent = err.message || "Failed to sign up.";
    }
  });
}

if (authLoginBtn) {
  authLoginBtn.addEventListener("click", async () => {
    if (!authEmail || !authPassword || !authError) return;
    authError.textContent = "";
    try {
      await signInWithEmailAndPassword(
        auth,
        authEmail.value.trim(),
        authPassword.value.trim()
      );
      closeAuthModal();
    } catch (err) {
      authError.textContent = err.message || "Failed to log in.";
    }
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
  });
}

onAuthStateChanged(auth, (user) => {
  if (user) {
    if (userEmailEl) userEmailEl.textContent = user.email || "";
    if (loginBtn) loginBtn.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "inline-flex";
    loadTickets();
  } else {
    if (userEmailEl) userEmailEl.textContent = "";
    if (loginBtn) loginBtn.style.display = "inline-flex";
    if (logoutBtn) logoutBtn.style.display = "none";
    clearTicketsUI();
  }
});

// ---------- SINGLE BET HEDGE ----------

const singleStakeA = document.getElementById("single-stakeA");
const singleSport = document.getElementById("single-sport");
const singleOddsA = document.getElementById("single-oddsA");
const singleFormatA = document.getElementById("single-formatA");
const singleOddsB = document.getElementById("single-oddsB");
const singleFormatB = document.getElementById("single-formatB");
const singleCalcBtn = document.getElementById("single-calc-btn");
const singleError = document.getElementById("single-error");

const singleSandboxOddsB = document.getElementById("single-sandbox-oddsB");
const singleSandboxFormatB = document.getElementById("single-sandbox-formatB");
const singleSandboxStakeB = document.getElementById("single-sandbox-stakeB");
const singleSandboxBtn = document.getElementById("single-sandbox-btn");

if (singleCalcBtn) {
  singleCalcBtn.addEventListener("click", () => {
    if (
      !singleStakeA ||
      !singleOddsA ||
      !singleOddsB ||
      !singleFormatA ||
      !singleFormatB
    )
      return;
    if (singleError) singleError.textContent = "";

    const stakeA = parseNumber(singleStakeA.value);
    const d1 = parseOddsInput(singleOddsA.value, singleFormatA.value);
    const d2 = parseOddsInput(singleOddsB.value, singleFormatB.value);

    if (!(stakeA > 0)) {
      if (singleError) singleError.textContent =
        "Enter a valid original stake on Side A.";
      return;
    }
    if (!(d1 > 1)) {
      if (singleError) singleError.textContent =
        "Enter valid original odds for Side A.";
      return;
    }
    if (!(d2 > 1)) {
      if (singleError) singleError.textContent =
        "Enter valid odds for Side B.";
      return;
    }

    const baseProfitA = stakeA * (d1 - 1);
    const hedgeStakeBE = stakeA / (d2 - 1);
    const profitA_BE = baseProfitA - hedgeStakeBE;
    const profitB_BE = hedgeStakeBE * (d2 - 1) - stakeA;

    setText(
      "single-be-stake",
      "Required hedge stake on Side B: " +
        toCurrency(hedgeStakeBE) +
        " (break-even if A loses)."
    );
    setText(
      "single-be-profitA",
      "If Side A wins: " +
        toCurrency(profitA_BE) +
        " after hedging."
    );
    setText(
      "single-be-profitB",
      "If Side B wins: " +
        toCurrency(profitB_BE) +
        " (≈ 0 at this stake)."
    );

    const stakeMatch = stakeA;
    const d2ReqMatch = 1 + stakeA / stakeMatch;
    const amReqMatch = decimalToAmerican(d2ReqMatch);
    const amReqMatchLabel = Number.isFinite(amReqMatch)
      ? amReqMatch > 0
        ? "+" + amReqMatch
        : String(amReqMatch)
      : d2ReqMatch.toFixed(3);
    setText(
      "single-be-profitOdds",
      "If you hedge with the same stake as Side A (" +
        toCurrency(stakeMatch) +
        "), Side B must be at least " +
        d2ReqMatch.toFixed(3) +
        " decimal (" +
        amReqMatchLabel +
        ") for you to profit when B wins."
    );

    // Prefill sandbox with break-even values
    if (singleSandboxOddsB) singleSandboxOddsB.value = singleOddsB.value;
    if (singleSandboxStakeB)
      singleSandboxStakeB.value = hedgeStakeBE.toFixed(2);
    if (singleSandboxFormatB && singleFormatB)
      singleSandboxFormatB.value = singleFormatB.value;
  });
}

if (singleSandboxBtn) {
  singleSandboxBtn.addEventListener("click", () => {
    if (
      !singleStakeA ||
      !singleOddsA ||
      !singleFormatA ||
      !singleSandboxOddsB ||
      !singleSandboxFormatB ||
      !singleSandboxStakeB
    )
      return;
    if (singleError) singleError.textContent = "";

    const stakeA = parseNumber(singleStakeA.value);
    const d1 = parseOddsInput(singleOddsA.value, singleFormatA.value);
    const d2 = parseOddsInput(
      singleSandboxOddsB.value,
      singleSandboxFormatB.value
    );
    const stakeB = parseNumber(singleSandboxStakeB.value);

    if (!(stakeA > 0) || !(stakeB > 0) || !(d1 > 1) || !(d2 > 1)) {
      if (singleError)
        singleError.textContent =
          "Please enter valid odds and stakes for both sides.";
      return;
    }

    const baseProfitA = stakeA * (d1 - 1);
    const profitA = baseProfitA - stakeB;
    const profitB = stakeB * (d2 - 1) - stakeA;

    const outA = document.getElementById("single-sandbox-outcomeA");
    const outB = document.getElementById("single-sandbox-outcomeB");
    const netA = document.getElementById("single-sandbox-netA");
    const netB = document.getElementById("single-sandbox-netB");

    if (outA)
      outA.textContent =
        "If Side A wins: " + toCurrency(profitA) + " total profit/loss.";
    if (outB)
      outB.textContent =
        "If Side B wins: " + toCurrency(profitB) + " total profit/loss.";
    if (netA) netA.textContent = "Net: " + toCurrency(profitA);
    if (netB) netB.textContent = "Net: " + toCurrency(profitB);
    setClass(netA, "value-main", profitA);
    setClass(netB, "value-main", profitB);
  });
}

// ---------- PARLAY BUILDER ----------

const parlayStake = document.getElementById("parlay-stake");
const parlayName = document.getElementById("parlay-name");
const parlayGlobalFormat = document.getElementById("parlay-global-format");
const parlayLegsContainer = document.getElementById("parlay-legs-container");
const parlayAddLegBtn = document.getElementById("parlay-add-leg");
const parlayCombinedOddsEl = document.getElementById("parlay-combined-odds");
const parlayPayoutEl = document.getElementById("parlay-payout");
const parlayProfitEl = document.getElementById("parlay-profit");

let parlayLegCount = 0;
const PARLAY_MAX_LEGS = 25;

function createLegCard(index) {
  const card = document.createElement("div");
  card.className = "leg-card";
  card.dataset.legIndex = String(index);

  card.innerHTML = `
    <div class="leg-header">
      <div class="leg-title">Leg ${index + 1}</div>
      <button type="button" class="leg-remove">Remove</button>
    </div>
    <div class="field-grid-2">
      <div class="field-col">
        <label>Team / selection</label>
        <input type="text" class="leg-team" placeholder="e.g. Eagles ML" />
      </div>
      <div class="field-col">
        <label>Sport / market</label>
        <input type="text" class="leg-sport" placeholder="e.g. NFL - Moneyline" />
      </div>
    </div>
    <div class="field-grid-2">
      <div class="field-col">
        <label>Original odds (Side A)</label>
        <input type="text" class="leg-oddsA" placeholder="-110 or 1.91" />
      </div>
      <div class="field-col">
        <label>Format</label>
        <select class="leg-formatA">
          <option value="american">American</option>
          <option value="decimal">Decimal</option>
        </select>
      </div>
    </div>
    <div class="field-grid-2">
      <div class="field-col">
        <label>Effective stake at risk on this leg</label>
        <input type="number" class="leg-stakeA" min="0" step="0.01" placeholder="Default = parlay stake" />
      </div>
      <div class="field-col">
        <label>Current odds on opposite side (B)</label>
        <input type="text" class="leg-oddsB" placeholder="+120 or 2.20" />
      </div>
    </div>
    <div class="field-grid-2">
      <div class="field-col">
        <label>Format</label>
        <select class="leg-formatB">
          <option value="american">American</option>
          <option value="decimal">Decimal</option>
        </select>
      </div>
      <div class="field-col">
        <button type="button" class="btn secondary full leg-calc">Calc hedge for this leg</button>
      </div>
    </div>
    <div class="result-box">
      <p class="leg-be-stake">Hedge stake on B: –</p>
      <p class="leg-be-profitA">If leg A side wins: –</p>
      <p class="leg-be-profitB">If leg B side wins: –</p>
    </div>
  `;

  const removeBtn = card.querySelector(".leg-remove");
  if (removeBtn) {
    removeBtn.addEventListener("click", () => {
      card.remove();
      parlayLegCount = Math.max(0, parlayLegCount - 1);
      updateParlaySummary();
    });
  }

  const calcBtn = card.querySelector(".leg-calc");
  if (calcBtn) {
    calcBtn.addEventListener("click", () => calcLegHedge(card));
  }

  return card;
}

function calcLegHedge(card) {
  const stakeInput = card.querySelector(".leg-stakeA");
  const oddsAInput = card.querySelector(".leg-oddsA");
  const oddsBInput = card.querySelector(".leg-oddsB");
  const formatASelect = card.querySelector(".leg-formatA");
  const formatBSelect = card.querySelector(".leg-formatB");
  const beStakeP = card.querySelector(".leg-be-stake");
  const beProfitAP = card.querySelector(".leg-be-profitA");
  const beProfitBP = card.querySelector(".leg-be-profitB");

  if (!stakeInput || !oddsAInput || !oddsBInput || !formatASelect || !formatBSelect)
    return;

  let stakeA = parseNumber(stakeInput.value);
  if (!(stakeA > 0)) {
    const globalStake = parlayStake ? parseNumber(parlayStake.value) : NaN;
    if (globalStake > 0) {
      stakeA = globalStake;
    } else {
      if (beStakeP) beStakeP.textContent = "Enter an effective stake or parlay stake first.";
      return;
    }
  }

  const d1 = parseOddsInput(oddsAInput.value, formatASelect.value);
  const d2 = parseOddsInput(oddsBInput.value, formatBSelect.value);
  if (!(d1 > 1) || !(d2 > 1)) {
    if (beStakeP) beStakeP.textContent = "Enter valid odds for both sides (A and B).";
    return;
  }

  const baseProfitA = stakeA * (d1 - 1);
  const hedgeStakeBE = stakeA / (d2 - 1);
  const profitA_BE = baseProfitA - hedgeStakeBE;
  const profitB_BE = hedgeStakeBE * (d2 - 1) - stakeA;

  if (beStakeP)
    beStakeP.textContent =
      "Hedge stake on B: " + toCurrency(hedgeStakeBE) + " (leg break-even if B wins).";
  if (beProfitAP)
    beProfitAP.textContent =
      "If leg A side wins: " +
      toCurrency(profitA_BE) +
      " on this leg's effective stake.";
  if (beProfitBP)
    beProfitBP.textContent =
      "If leg B side wins: " + toCurrency(profitB_BE) + " (≈0 at this stake).";
}

if (parlayAddLegBtn && parlayLegsContainer) {
  parlayAddLegBtn.addEventListener("click", () => {
    if (parlayLegCount >= PARLAY_MAX_LEGS) return;
    const index = parlayLegCount;
    const card = createLegCard(index);
    parlayLegsContainer.appendChild(card);
    parlayLegCount += 1;
    updateParlaySummary();
  });
}

function updateParlaySummary() {
  if (!parlayLegsContainer || !parlayCombinedOddsEl || !parlayPayoutEl || !parlayProfitEl)
    return;

  const stake = parlayStake ? parseNumber(parlayStake.value) : NaN;
  const cards = parlayLegsContainer.querySelectorAll(".leg-card");
  if (!cards.length || !(stake > 0)) {
    parlayCombinedOddsEl.textContent = "Combined decimal odds: –";
    parlayPayoutEl.textContent = "Potential payout (if all legs win): –";
    parlayProfitEl.textContent = "Potential profit: –";
    return;
  }

  let combinedDecimal = 1;
  cards.forEach((card) => {
    const oddsInput = card.querySelector(".leg-oddsA");
    const formatSelect = card.querySelector(".leg-formatA");
    if (!oddsInput || !formatSelect) return;
    const d = parseOddsInput(oddsInput.value, formatSelect.value);
    if (d > 1) {
      combinedDecimal *= d;
    }
  });

  if (!(combinedDecimal > 1)) {
    parlayCombinedOddsEl.textContent = "Combined decimal odds: –";
    parlayPayoutEl.textContent = "Potential payout (if all legs win): –";
    parlayProfitEl.textContent = "Potential profit: –";
    return;
  }

  const payout = stake * combinedDecimal;
  const profit = payout - stake;
  parlayCombinedOddsEl.textContent =
    "Combined decimal odds: " + combinedDecimal.toFixed(3);
  parlayPayoutEl.textContent =
    "Potential payout (if all legs win): " + toCurrency(payout);
  parlayProfitEl.textContent =
    "Potential profit: " + toCurrency(profit);
}

if (parlayStake) {
  parlayStake.addEventListener("input", updateParlaySummary);
}
if (parlayLegsContainer) {
  parlayLegsContainer.addEventListener("input", (event) => {
    const target = event.target;
    if (
      target &&
      (target.classList.contains("leg-oddsA") ||
        target.classList.contains("leg-formatA"))
    ) {
      updateParlaySummary();
    }
  });
}

// ---------- SAVE TICKETS & HISTORY ----------

const singleSaveBtn = document.getElementById("single-save-ticket");
const singleSaveStatus = document.getElementById("single-save-status");
const parlaySaveBtn = document.getElementById("parlay-save-ticket");
const parlaySaveStatus = document.getElementById("parlay-save-status");
const ticketsListEl = document.getElementById("tickets-list");
const summaryTotalEl = document.getElementById("summary-total");
const summaryWinsEl = document.getElementById("summary-wins");
const summaryLossesEl = document.getElementById("summary-losses");

function currentUser() {
  return auth.currentUser || null;
}

async function saveSingleTicket() {
  const user = currentUser();
  if (!user) {
    if (singleSaveStatus) singleSaveStatus.textContent = "Log in to save tickets.";
    return;
  }
  if (
    !singleStakeA ||
    !singleOddsA ||
    !singleFormatA ||
    !singleOddsB ||
    !singleFormatB
  )
    return;

  const stakeA = parseNumber(singleStakeA.value);
  const d1 = parseOddsInput(singleOddsA.value, singleFormatA.value);
  const d2 = parseOddsInput(singleOddsB.value, singleFormatB.value);
  if (!(stakeA > 0) || !(d1 > 1) || !(d2 > 1)) {
    if (singleSaveStatus)
      singleSaveStatus.textContent = "Enter a valid single ticket before saving.";
    return;
  }

  const baseProfitA = stakeA * (d1 - 1);
  const hedgeStakeBE = stakeA / (d2 - 1);
  const profitA_BE = baseProfitA - hedgeStakeBE;
  const profitB_BE = hedgeStakeBE * (d2 - 1) - stakeA;

  const ticket = {
    type: "single",
    sport: singleSport ? singleSport.value : "",
    stakeA,
    oddsA: singleOddsA.value,
    formatA: singleFormatA.value,
    oddsB: singleOddsB.value,
    formatB: singleFormatB.value,
    breakEvenStakeB: hedgeStakeBE,
    profitIfA: profitA_BE,
    profitIfB: profitB_BE,
    status: "pending",
    createdAt: Date.now(),
  };

  const ticketsRef = ref(db, "users/" + user.uid + "/tickets");
  const newRef = push(ticketsRef);
  await set(newRef, ticket);
  if (singleSaveStatus) singleSaveStatus.textContent = "Ticket saved.";
}

async function saveParlayTicket() {
  const user = currentUser();
  if (!user) {
    if (parlaySaveStatus) parlaySaveStatus.textContent = "Log in to save parlay tickets.";
    return;
  }
  if (!parlayStake || !parlayLegsContainer) return;

  const stake = parseNumber(parlayStake.value);
  if (!(stake > 0)) {
    if (parlaySaveStatus)
      parlaySaveStatus.textContent = "Enter a valid parlay stake before saving.";
    return;
  }

  const name = parlayName ? parlayName.value : "";
  const cards = [...parlayLegsContainer.querySelectorAll(".leg-card")];
  if (!cards.length) {
    if (parlaySaveStatus)
      parlaySaveStatus.textContent = "Add at least one leg before saving.";
    return;
  }

  const legs = cards.map((card, idx) => {
    const team = card.querySelector(".leg-team")?.value || "";
    const sport = card.querySelector(".leg-sport")?.value || "";
    const oddsA = card.querySelector(".leg-oddsA")?.value || "";
    const formatA = card.querySelector(".leg-formatA")?.value || "american";
    const oddsB = card.querySelector(".leg-oddsB")?.value || "";
    const formatB = card.querySelector(".leg-formatB")?.value || "american";
    const effStake = parseNumber(card.querySelector(".leg-stakeA")?.value || "") || NaN;

    return {
      index: idx + 1,
      team,
      sport,
      oddsA,
      formatA,
      oddsB,
      formatB,
      effectiveStake: effStake,
    };
  });

  let combinedDecimal = 1;
  cards.forEach((card) => {
    const d = parseOddsInput(
      card.querySelector(".leg-oddsA")?.value || "",
      card.querySelector(".leg-formatA")?.value || "american"
    );
    if (d > 1) combinedDecimal *= d;
  });
  const payout = combinedDecimal > 1 ? stake * combinedDecimal : null;
  const profit = payout !== null ? payout - stake : null;

  const ticket = {
    type: "parlay",
    name,
    stake,
    legs,
    combinedDecimal: combinedDecimal > 1 ? combinedDecimal : null,
    potentialPayout: payout,
    potentialProfit: profit,
    status: "pending",
    createdAt: Date.now(),
  };

  const ticketsRef = ref(db, "users/" + user.uid + "/tickets");
  const newRef = push(ticketsRef);
  await set(newRef, ticket);
  if (parlaySaveStatus) parlaySaveStatus.textContent = "Parlay ticket saved.";
}

if (singleSaveBtn) {
  singleSaveBtn.addEventListener("click", () => {
    saveSingleTicket().catch((err) => {
      if (singleSaveStatus)
        singleSaveStatus.textContent = err.message || "Failed to save ticket.";
    });
  });
}
if (parlaySaveBtn) {
  parlaySaveBtn.addEventListener("click", () => {
    saveParlayTicket().catch((err) => {
      if (parlaySaveStatus)
        parlaySaveStatus.textContent = err.message || "Failed to save parlay ticket.";
    });
  });
}

function clearTicketsUI() {
  if (ticketsListEl) ticketsListEl.innerHTML = "";
  if (summaryTotalEl) summaryTotalEl.textContent = "0";
  if (summaryWinsEl) summaryWinsEl.textContent = "0";
  if (summaryLossesEl) summaryLossesEl.textContent = "0";
}

function renderTicketItem(key, data) {
  const card = document.createElement("div");
  card.className = "ticket-card";
  card.dataset.ticketKey = key;

  const date = new Date(data.createdAt || Date.now());
  const typeLabel = data.type === "parlay" ? "Parlay" : "Single";
  const name = data.type === "parlay"
    ? data.name || "Parlay ticket"
    : data.sport || "Single";
  const status = data.status || "pending";

  card.innerHTML = `
    <div class="ticket-meta">
      <div>
        <div><strong>${typeLabel}</strong> • ${name}</div>
        <div style="font-size:11px;color:#9ca3af;">${date.toLocaleString()}</div>
      </div>
      <div class="ticket-tags">
        <span class="tag">${status}</span>
        ${data.type === "parlay" ? `<span class="tag">${(data.legs || []).length} legs</span>` : ""}
      </div>
    </div>
    <div class="ticket-actions">
      <button type="button" class="btn secondary small ticket-win">Mark Win</button>
      <button type="button" class="btn secondary small ticket-loss">Mark Loss</button>
    </div>
  `;

  const statusTag = card.querySelector(".tag");
  if (statusTag) {
    statusTag.classList.remove("win", "loss");
    if (status === "win") statusTag.classList.add("win");
    if (status === "loss") statusTag.classList.add("loss");
  }

  const winBtn = card.querySelector(".ticket-win");
  const lossBtn = card.querySelector(".ticket-loss");

  if (winBtn) {
    winBtn.addEventListener("click", () => updateTicketStatus(key, "win"));
  }
  if (lossBtn) {
    lossBtn.addEventListener("click", () => updateTicketStatus(key, "loss"));
  }

  return card;
}

function updateSummaryFromSnapshot(snapshot) {
  let total = 0;
  let wins = 0;
  let losses = 0;
  snapshot.forEach((child) => {
    total += 1;
    const status = child.val().status || "pending";
    if (status === "win") wins += 1;
    if (status === "loss") losses += 1;
  });
  if (summaryTotalEl) summaryTotalEl.textContent = String(total);
  if (summaryWinsEl) summaryWinsEl.textContent = String(wins);
  if (summaryLossesEl) summaryLossesEl.textContent = String(losses);
}

async function updateTicketStatus(key, status) {
  const user = currentUser();
  if (!user) return;
  const ticketRef = ref(db, "users/" + user.uid + "/tickets/" + key);
  await update(ticketRef, { status });
}

function loadTickets() {
  const user = currentUser();
  if (!user || !ticketsListEl) return;

  const ticketsRef = ref(db, "users/" + user.uid + "/tickets");
  onValue(ticketsRef, (snapshot) => {
    ticketsListEl.innerHTML = "";
    snapshot.forEach((child) => {
      const card = renderTicketItem(child.key, child.val());
      ticketsListEl.appendChild(card);
    });
    updateSummaryFromSnapshot(snapshot);
  });
}

// ---------- BASIC HELPER TESTS (console) ----------

(function runHelperTests() {
  console.group("Hedge Machine helper tests");
  console.assert(americanToDecimal(100) === 2, "+100 → 2.0");
  console.assert(
    Math.abs(americanToDecimal(-150) - (100 / 150 + 1)) < 1e-9,
    "-150 decimal"
  );
  console.assert(decimalToAmerican(2) === 100, "2.0 → +100");
  console.assert(decimalToAmerican(1.5) === -200, "1.5 → -200");
  console.assert(
    parseOddsInput("+250", "american") === 3.5,
    "parse +250"
  );
  console.assert(
    parseOddsInput("1.80", "decimal") === 1.8,
    "parse 1.80"
  );
  console.groupEnd();
})();
