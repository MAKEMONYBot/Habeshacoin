const CONFIG = {
  STORAGE_KEY: "one_habesha_coin_state_v2",
  OWNER_PIN: "2026",
  TIKTOK_URL: "https://www.tiktok.com/@mrabdu.ai",
  AD_DIRECT_LINK: "https://arwf.org/4/22fede62b839a34aba9d2a973e166aa9",
  EXCLUSIVE_APP_1_URL: "https://arwf.org/4/22fede62b839a34aba9d2a973e166aa9",
  EXCLUSIVE_APP_2_URL: "https://arwf.org/4/22fede62b839a34aba9d2a973e166aa9",
  TIKTOK_MIN_SECONDS: 8,
  AD_WAIT_SECONDS: 10,
  EXCLUSIVE_APP_MIN_SECONDS: 12,
  REWARDS: {
    DAILY_CHECKIN: 0.5,
    TIKTOK_FOLLOW: 2.0,
    AD_VIEW: 0.2,
    EXCLUSIVE_APP: 10.0,
    REFERRAL_BONUS: 1.0
  }
};

function createDefaultState() {
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return {
    userId: `HBC-${randomSuffix}`,
    balance: 0,
    referrals: 0,
    completedTasksCount: 0,
    lastCheckinDate: null,
    tiktokClaimed: false,
    exclusiveAppCompleted: null,
    withdrawals: []
  };
}

let state = loadState();

let activeTimers = {
  tiktok: null,
  ad: null,
  app1: null,
  app2: null
};

let secretTapCount = 0;
let secretTapResetTimer = null;

function loadState() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
    if (!raw) return createDefaultState();
    return { ...createDefaultState(), ...JSON.parse(raw) };
  } catch (err) {
    console.error("Failed to load state:", err);
    return createDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error("Failed to save state:", err);
  }
}

function showToast(message) {
  const toast = document.getElementById("toastBox");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 3000);
}

function getTodayString() {
  return new Date().toISOString().slice(0, 10);
}

function formatHBC(value) {
  return `${Number(value || 0).toFixed(2)} HBC`;
}

function getReferralLink() {
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  return `${baseUrl}?ref=${encodeURIComponent(state.userId)}`;
}

/* ---------------- Navigation ---------------- */
function initNavigation() {
  const navButtons = document.querySelectorAll(".nav-btn");
  const tabViews = document.querySelectorAll(".tab-view");

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetTabId = btn.dataset.tab;
      navButtons.forEach((b) => b.classList.toggle("active", b === btn));
      tabViews.forEach((view) => {
        view.classList.toggle("active", view.id === targetTabId);
      });
    });
  });
}

/* ---------------- Daily Check-in ---------------- */
function initDailyCheckin() {
  const btn = document.getElementById("dailyCheckinBtn");
  btn.addEventListener("click", () => {
    const today = getTodayString();
    if (state.lastCheckinDate === today) {
      showToast("የዛሬውን ዕለታዊ ቼክ-ኢን አግኝተዋል።");
      return;
    }
    state.lastCheckinDate = today;
    state.balance += CONFIG.REWARDS.DAILY_CHECKIN;
    state.completedTasksCount += 1;
    saveState();
    renderAll();
    showToast(`+${CONFIG.REWARDS.DAILY_CHECKIN.toFixed(2)} HBC በራሱ ተጨምሯል!`);
  });
}

/* ---------------- Auto-Reward Countdown Helper ---------------- */
function runAutoRewardCountdown(timerKey, seconds, statusEl, onComplete) {
  clearInterval(activeTimers[timerKey]);
  let left = seconds;

  if (statusEl) {
    statusEl.textContent = `ታስኩ እየተሰራ ነው... ${left} ሰከንድ ቀርቷል`;
  }

  activeTimers[timerKey] = setInterval(() => {
    left -= 1;
    if (left > 0) {
      if (statusEl) {
        statusEl.textContent = `ታስኩ እየተሰራ ነው... ${left} ሰከንድ ቀርቷል`;
      }
    } else {
      clearInterval(activeTimers[timerKey]);
      activeTimers[timerKey] = null;
      onComplete();
    }
  }, 1000);
}

/* ---------------- TikTok Task (@mrabdu.ai = +2 HBC Auto) ---------------- */
function initTikTokTask() {
  const openBtn = document.getElementById("tiktokOpenBtn");
  const statusEl = document.getElementById("tiktokTaskStatus");

  openBtn.addEventListener("click", () => {
    if (state.tiktokClaimed || activeTimers.tiktok) return;

    runAutoRewardCountdown(
      "tiktok",
      CONFIG.TIKTOK_MIN_SECONDS,
      statusEl,
      () => {
        if (state.tiktokClaimed) return;
        state.tiktokClaimed = true;
        state.balance += CONFIG.REWARDS.TIKTOK_FOLLOW;
        state.completedTasksCount += 1;
        saveState();
        renderAll();
        showToast(`+${CONFIG.REWARDS.TIKTOK_FOLLOW.toFixed(2)} HBC በራሱ ተጨምሯል!`);
      }
    );
  });
}

/* ---------------- Ad Direct Link Task (+0.20 HBC Auto) ---------------- */
function initAdTask() {
  const openAdBtn = document.getElementById("openAdLinkBtn");
  const statusEl = document.getElementById("adTimerStatus");

  openAdBtn.addEventListener("click", () => {
    if (activeTimers.ad) return;
    window.open(CONFIG.AD_DIRECT_LINK, "_blank", "noopener,noreferrer");

    runAutoRewardCountdown(
      "ad",
      CONFIG.AD_WAIT_SECONDS,
      statusEl,
      () => {
        state.balance += CONFIG.REWARDS.AD_VIEW;
        state.completedTasksCount += 1;
        saveState();
        renderAll();
        statusEl.textContent = "ታስኩ ተጠናቋል! እንደገና ለማየት 'ማስታወቂያ ክፈት' ይጫኑ።";
        showToast(`+${CONFIG.REWARDS.AD_VIEW.toFixed(2)} HBC በራሱ ተጨምሯል!`);
      }
    );
  });
}

/* ---------------- Exclusive App Tasks (+10 HBC Auto, One Only) ---------------- */
function bindAutoExclusiveApp(appKey, url, openBtnId, statusId) {
  const openBtn = document.getElementById(openBtnId);
  const statusEl = document.getElementById(statusId);

  openBtn.addEventListener("click", () => {
    if (state.exclusiveAppCompleted || activeTimers[appKey]) return;
    window.open(url, "_blank", "noopener,noreferrer");

    runAutoRewardCountdown(
      appKey,
      CONFIG.EXCLUSIVE_APP_MIN_SECONDS,
      statusEl,
      () => {
        if (state.exclusiveAppCompleted) return;
        state.exclusiveAppCompleted = appKey;
        state.balance += CONFIG.REWARDS.EXCLUSIVE_APP;
        state.completedTasksCount += 1;
        saveState();
        renderAll();
        showToast(`+${CONFIG.REWARDS.EXCLUSIVE_APP.toFixed(2)} HBC በራሱ ተጨምሯል!`);
      }
    );
  });
}

function initExclusiveAppTasks() {
  bindAutoExclusiveApp(
    "app1",
    CONFIG.EXCLUSIVE_APP_1_URL,
    "openAppTask1Btn",
    "appTask1Status"
  );
  bindAutoExclusiveApp(
    "app2",
    CONFIG.EXCLUSIVE_APP_2_URL,
    "openAppTask2Btn",
    "appTask2Status"
  );
}

/* ---------------- Referrals (Copy & Share) ---------------- */
function initReferrals() {
  const copyBtn = document.getElementById("copyRefBtn");
  const shareBtn = document.getElementById("shareRefBtn");
  const inputEl = document.getElementById("referralLinkInput");

  inputEl.value = getReferralLink();

  copyBtn.addEventListener("click", async () => {
    const link = getReferralLink();
    try {
      await navigator.clipboard.writeText(link);
      showToast("የግብዣ ሊንክ ኮፒ ተደርጓል!");
    } catch {
      inputEl.select();
      document.execCommand("copy");
      showToast("የግብዣ ሊንክ ኮፒ ተደርጓል!");
    }
  });

  shareBtn.addEventListener("click", async () => {
    const link = getReferralLink();
    const shareText = `በOne Habesha Coin (HBC) ታስኮችን ሰርተው HBC ይሰብስቡ፦ ${link}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "One Habesha Coin",
          text: shareText,
          url: link
        });
      } catch (err) {
        if (err && err.name !== "AbortError") {
          showToast("ማጋራት አልተሳካም፤ Copy ይጠቀሙ።");
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(link);
        showToast("ሊንኩ ኮፒ ተደርጓል፤ በTelegram ወይም WhatsApp ይላኩ።");
      } catch {
        showToast("እባክዎ Copy የሚለውን ይጫኑ።");
      }
    }
  });
}

/* ---------------- Withdraw & Owner Approval ---------------- */
function initWithdrawals() {
  const form = document.getElementById("withdrawForm");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const method = document.getElementById("withdrawMethod").value;
    const address = document.getElementById("withdrawAddress").value.trim();
    const amount = parseFloat(document.getElementById("withdrawAmount").value);

    if (!address) {
      showToast("እባክዎ ስልክ ቁጥር ወይም አድራሻ ያስገቡ።");
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      showToast("ትክክለኛ የHBC መጠን ያስገቡ።");
      return;
    }
    if (amount > state.balance) {
      showToast("በቂ ቀሪ ሂሳብ የለዎትም።");
      return;
    }

    state.balance -= amount;
    const requestItem = {
      id: `WD-${Date.now()}`,
      userId: state.userId,
      method,
      address,
      amount,
      status: "Pending",
      createdAt: new Date().toLocaleString()
    };

    state.withdrawals.unshift(requestItem);
    saveState();
    form.reset();
    renderAll();
    showToast("የማውጫ ጥያቄዎ ተልኳል (Pending)።");
  });
}

function updateWithdrawalStatus(requestId, newStatus) {
  const item = state.withdrawals.find((w) => w.id === requestId);
  if (!item) return;

  if (item.status === "Pending" && newStatus === "Rejected") {
    state.balance += item.amount;
  }
  item.status = newStatus;
  saveState();
  renderAll();
  showToast(`ጥያቄው ${newStatus} ሆኗል።`);
}

/* ---------------- 5-Tap + PIN (2026) Owner Setting & Security ---------------- */
function initOwnerSecurity() {
  const userIdEl = document.getElementById("profileUserId");
  const ownerPanel = document.getElementById("ownerPanelSection");
  const closeBtn = document.getElementById("closeOwnerPanelBtn");
  const resetBtn = document.getElementById("ownerResetDataBtn");

  userIdEl.addEventListener("click", () => {
    secretTapCount += 1;
    clearTimeout(secretTapResetTimer);
    secretTapResetTimer = setTimeout(() => {
      secretTapCount = 0;
    }, 2000);

    if (secretTapCount >= 5) {
      secretTapCount = 0;
      const pin = prompt("Owner PIN ያስገቡ:");
      if (pin === CONFIG.OWNER_PIN) {
        ownerPanel.classList.remove("hidden");
        renderOwnerWithdrawals();
        showToast("ወደ Owner Setting & Dashboard ገብተዋል።");
      } else if (pin !== null) {
        showToast("የተሳሳተ PIN ነው!");
      }
    }
  });

  closeBtn.addEventListener("click", () => {
    ownerPanel.classList.add("hidden");
  });

  resetBtn.addEventListener("click", () => {
    const ok = confirm("ሁሉንም ባላንስ፣ ታስክ እና ታሪክ ወደ 0 ሪሴት ማድረግ ይፈልጋሉ?");
    if (!ok) return;
    localStorage.removeItem(CONFIG.STORAGE_KEY);
    state = createDefaultState();
    Object.keys(activeTimers).forEach((k) => {
      clearInterval(activeTimers[k]);
      activeTimers[k] = null;
    });
    saveState();
    renderAll();
    showToast("ዳታ ሙሉ በሙሉ ሪሴት ተደርጓል።");
  });
}

/* ---------------- Rendering ---------------- */
function renderWithdrawHistory() {
  const listEl = document.getElementById("withdrawHistoryList");
  if (!state.withdrawals.length) {
    listEl.innerHTML = `<p class="helper-text">እስካሁን የማውጫ ጥያቄ የለም።</p>`;
    return;
  }

  listEl.innerHTML = state.withdrawals
    .map(
      (w) => `
      <div class="history-item">
        <div>
          <strong>${Number(w.amount).toFixed(2)} HBC</strong> • <span>${w.method}</span>
          <div class="helper-text">${w.address}</div>
        </div>
        <span class="status-badge status-${w.status.toLowerCase()}">${w.status}</span>
      </div>
    `
    )
    .join("");
}

function renderOwnerWithdrawals() {
  const ownerListEl = document.getElementById("ownerWithdrawalsList");
  if (!ownerListEl) return;

  if (!state.withdrawals.length) {
    ownerListEl.innerHTML = `<p class="helper-text">የማውጫ ጥያቄ የለም።</p>`;
    return;
  }

  ownerListEl.innerHTML = state.withdrawals
    .map(
      (w) => `
      <div class="history-item owner-item">
        <div>
          <strong>${w.userId}</strong> • <strong>${Number(w.amount).toFixed(2)} HBC</strong>
          <div class="helper-text">${w.method}: ${w.address}</div>
          <div class="helper-text">Status: <strong>${w.status}</strong></div>
        </div>
        <div class="owner-actions">
          <button type="button" class="btn btn-small btn-approve" data-id="${w.id}" data-action="Approved">
            Approve
          </button>
          <button type="button" class="btn btn-small btn-reject" data-id="${w.id}" data-action="Rejected">
            Reject
          </button>
        </div>
      </div>
    `
    )
    .join("");

  ownerListEl.querySelectorAll("button[data-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      updateWithdrawalStatus(btn.dataset.id, btn.dataset.action);
    });
  });
}

function renderAll() {
  const formattedBalance = formatHBC(state.balance);
  document.getElementById("headerBalanceText").textContent = formattedBalance;
  document.getElementById("homeBalanceAmount").textContent = formattedBalance;
  document.getElementById("profileBalance").textContent = formattedBalance;

  document.getElementById("homeReferralCount").textContent = state.referrals;
  document.getElementById("referralCountText").textContent = state.referrals;
  document.getElementById("homeCompletedTasks").textContent = state.completedTasksCount;
  document.getElementById("profileUserId").textContent = state.userId;
  document.getElementById("referralLinkInput").value = getReferralLink();

  const checkinBtn = document.getElementById("dailyCheckinBtn");
  const checkinStatus = document.getElementById("checkinStatusText");
  if (state.lastCheckinDate === getTodayString()) {
    checkinBtn.disabled = true;
    checkinStatus.textContent = "የዛሬ ቼክ-ኢን ተጠናቋል — ነገ ይመለሱ።";
  } else {
    checkinBtn.disabled = false;
    checkinStatus.textContent = "ዛሬ ቼክ-ኢን ማድረግ ይችላሉ";
  }

  const tiktokOpenBtn = document.getElementById("tiktokOpenBtn");
  const tiktokStatus = document.getElementById("tiktokTaskStatus");
  if (state.tiktokClaimed) {
    tiktokOpenBtn.classList.add("disabled");
    tiktokOpenBtn.textContent = "ተጠናቋል ✓ (+2.00 HBC)";
    if (tiktokStatus) tiktokStatus.textContent = "ተጠናቋል — +2.00 HBC በራሱ ተጨምሯል።";
  }

  const open1 = document.getElementById("openAppTask1Btn");
  const status1 = document.getElementById("appTask1Status");
  const open2 = document.getElementById("openAppTask2Btn");
  const status2 = document.getElementById("appTask2Status");

  if (state.exclusiveAppCompleted === "app1") {
    open1.disabled = true;
    open1.textContent = "ተጠናቋል ✓ (+10.00 HBC)";
    if (status1) status1.textContent = "ተጠናቋል — +10.00 HBC በራሱ ተጨምሯል።";

    open2.disabled = true;
    open2.textContent = "ተዘግቷል";
    if (status2) status2.textContent = "አማራጭ 1 ስለተጠናቀቀ ይህ ተዘግቷል።";
  } else if (state.exclusiveAppCompleted === "app2") {
    open1.disabled = true;
    open1.textContent = "ተዘግቷል";
    if (status1) status1.textContent = "አማራጭ 2 ስለተጠናቀቀ ይህ ተዘግቷል።";

    open2.disabled = true;
    open2.textContent = "ተጠናቋል ✓ (+10.00 HBC)";
    if (status2) status2.textContent = "ተጠናቋል — +10.00 HBC በራሱ ተጨምሯል።";
  } else {
    open1.disabled = false;
    open2.disabled = false;
  }

  renderWithdrawHistory();
  renderOwnerWithdrawals();
}

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initDailyCheckin();
  initTikTokTask();
  initAdTask();
  initExclusiveAppTasks();
  initReferrals();
  initWithdrawals();
  initOwnerSecurity();
  renderAll();
});
