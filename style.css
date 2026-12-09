const CONFIG = {
  STORAGE_KEY: "one_habesha_coin_state_v1",
  OWNER_PIN: "2026",
  AD_DIRECT_LINK: "https://arwf.org/4/22fede62b839a34aba9d2a973e166aa9",
  AD_WAIT_SECONDS: 10,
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
    tiktokOpened: false,
    tiktokClaimed: false,
    exclusiveAppCompleted: null, // "app1" | "app2" | null
    withdrawals: []
  };
}

let state = loadState();
let adCountdownTimer = null;
let adSecondsLeft = 0;
let adReadyToClaim = false;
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
  }, 2800);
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
    showToast(`+${CONFIG.REWARDS.DAILY_CHECKIN.toFixed(2)} HBC ተጨምሯል!`);
  });
}

/* ---------------- TikTok Task (@mrabdu.ai = +2 HBC) ---------------- */
function initTikTokTask() {
  const openBtn = document.getElementById("tiktokOpenBtn");
  const claimBtn = document.getElementById("tiktokClaimBtn");

  openBtn.addEventListener("click", () => {
    state.tiktokOpened = true;
    saveState();
  });

  claimBtn.addEventListener("click", () => {
    if (state.tiktokClaimed) {
      showToast("የTikTok ታስክ ሽልማት አስቀድሞ ተወስዷል።");
      return;
    }
    if (!state.tiktokOpened) {
      showToast("መጀመሪያ 'TikTok ክፈት' ብለው አካውንቱን ፎሎ ያድርጉ።");
      return;
    }
    state.tiktokClaimed = true;
    state.balance += CONFIG.REWARDS.TIKTOK_FOLLOW;
    state.completedTasksCount += 1;
    saveState();
    renderAll();
    showToast(`+${CONFIG.REWARDS.TIKTOK_FOLLOW.toFixed(2)} HBC ተሰጥቶዎታል!`);
  });
}

/* ---------------- Ad Direct Link Task ---------------- */
function initAdTask() {
  const openAdBtn = document.getElementById("openAdLinkBtn");
  const claimAdBtn = document.getElementById("claimAdRewardBtn");
  const statusEl = document.getElementById("adTimerStatus");

  openAdBtn.addEventListener("click", () => {
    window.open(CONFIG.AD_DIRECT_LINK, "_blank", "noopener,noreferrer");

    adReadyToClaim = false;
    claimAdBtn.disabled = true;
    adSecondsLeft = CONFIG.AD_WAIT_SECONDS;
    statusEl.textContent = `እባክዎ ${adSecondsLeft} ሰከንድ ይጠብቁ...`;

    clearInterval(adCountdownTimer);
    adCountdownTimer = setInterval(() => {
      adSecondsLeft -= 1;
      if (adSecondsLeft > 0) {
        statusEl.textContent = `እባክዎ ${adSecondsLeft} ሰከንድ ይጠብቁ...`;
      } else {
        clearInterval(adCountdownTimer);
        adReadyToClaim = true;
        claimAdBtn.disabled = false;
        statusEl.textContent = "ዝግጁ ነው! ሽልማትዎን ይቀበሉ።";
      }
    }, 1000);
  });

  claimAdBtn.addEventListener("click", () => {
    if (!adReadyToClaim) {
      showToast("እባክዎ 10 ሰከንድ ይጠብቁ።");
      return;
    }
    adReadyToClaim = false;
    claimAdBtn.disabled = true;
    statusEl.textContent = "ሽልማት ተወስዷል። እንደገና ለማየት 'ማስታወቂያ ክፈት' ይጫኑ።";

    state.balance += CONFIG.REWARDS.AD_VIEW;
    state.completedTasksCount += 1;
    saveState();
    renderAll();
    showToast(`+${CONFIG.REWARDS.AD_VIEW.toFixed(2)} HBC ተጨምሯል!`);
  });
}

/* ---------------- Exclusive App Tasks ---------------- */
function completeExclusiveApp(choice) {
  if (state.exclusiveAppCompleted) {
    showToast("አስቀድመው አንድ የአፕሊኬሽን ታስክ አጠናቀዋል።");
    return;
  }
  state.exclusiveAppCompleted = choice;
  state.balance += CONFIG.REWARDS.EXCLUSIVE_APP;
  state.completedTasksCount += 1;
  saveState();
  renderAll();
  showToast(`+${CONFIG.REWARDS.EXCLUSIVE_APP.toFixed(2)} HBC ሽልማት ተጨምሯል!`);
}

function initExclusiveAppTasks() {
  document.getElementById("completeAppTask1Btn").addEventListener("click", () => {
    completeExclusiveApp("app1");
  });
  document.getElementById("completeAppTask2Btn").addEventListener("click", () => {
    completeExclusiveApp("app2");
  });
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

/* ---------------- 5-Tap + PIN (2026) Owner Security ---------------- */
function initOwnerSecurity() {
  const userIdEl = document.getElementById("profileUserId");
  const ownerPanel = document.getElementById("ownerPanelSection");
  const closeBtn = document.getElementById("closeOwnerPanelBtn");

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
        showToast("ወደ Owner Dashboard ገብተዋል።");
      } else if (pin !== null) {
        showToast("የተሳሳተ PIN ነው!");
      }
    }
  });

  closeBtn.addEventListener("click", () => {
    ownerPanel.classList.add("hidden");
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

  const tiktokClaimBtn = document.getElementById("tiktokClaimBtn");
  if (state.tiktokClaimed) {
    tiktokClaimBtn.disabled = true;
    tiktokClaimBtn.textContent = "ተወስዷል ✓";
  } else {
    tiktokClaimBtn.disabled = false;
    tiktokClaimBtn.textContent = "ቬሪፋይ & ተቀበል";
  }

  const app1Btn = document.getElementById("completeAppTask1Btn");
  const app2Btn = document.getElementById("completeAppTask2Btn");
  if (state.exclusiveAppCompleted === "app1") {
    app1Btn.disabled = true;
    app1Btn.textContent = "ተጠናቋል ✓";
    app2Btn.disabled = true;
    app2Btn.textContent = "ተዘግቷል";
  } else if (state.exclusiveAppCompleted === "app2") {
    app1Btn.disabled = true;
    app1Btn.textContent = "ተዘግቷል";
    app2Btn.disabled = true;
    app2Btn.textContent = "ተጠናቋል ✓";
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
