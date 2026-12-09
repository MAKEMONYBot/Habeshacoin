const CONFIG = {
  STORAGE_KEY: "one_habesha_coin_state_v2",
  OWNER_PIN: "2026",
  TIKTOK_URL: "https://www.tiktok.com/@mrabdu.ai",
  TIKTOK_VERIFY_CODE: "HBC-2026",
  EXCLUSIVE_APP_CODE: "APP-10",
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

let tiktokTracker = {
  openedAt: null,
  verifiedReady: false,
  timer: null
};

let adTracker = {
  timer: null,
  secondsLeft: 0,
  readyToClaim: false
};

let appTracker = {
  app1: { openedAt: null, verifiedReady: false, timer: null },
  app2: { openedAt: null, verifiedReady: false, timer: null }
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
    showToast(`+${CONFIG.REWARDS.DAILY_CHECKIN.toFixed(2)} HBC ተጨምሯል!`);
  });
}

/* ---------------- External Time + Code Verification ---------------- */
function startExternalVerification(tracker, requiredSeconds, statusElId, claimBtnId, readyMessage) {
  const statusEl = document.getElementById(statusElId);
  const claimBtn = document.getElementById(claimBtnId);

  tracker.openedAt = Date.now();
  tracker.verifiedReady = false;
  if (claimBtn) claimBtn.disabled = true;
  clearInterval(tracker.timer);

  const updateProgress = () => {
    const elapsedSeconds = Math.floor((Date.now() - tracker.openedAt) / 1000);
    const remaining = requiredSeconds - elapsedSeconds;

    if (remaining > 0) {
      if (statusEl) {
        statusEl.textContent = `እየተረጋገጠ ነው... ቢያንስ ${remaining} ሰከንድ ቆይተው ይመለሱ።`;
      }
    } else {
      clearInterval(tracker.timer);
      tracker.verifiedReady = true;
      if (claimBtn) claimBtn.disabled = false;
      if (statusEl) {
        statusEl.textContent = readyMessage;
      }
    }
  };

  updateProgress();
  tracker.timer = setInterval(updateProgress, 1000);
}

function initTikTokTask() {
  const openBtn = document.getElementById("tiktokOpenBtn");
  const claimBtn = document.getElementById("tiktokClaimBtn");
  const codeInput = document.getElementById("tiktokVerifyCodeInput");

  openBtn.addEventListener("click", () => {
    if (state.tiktokClaimed) return;
    startExternalVerification(
      tiktokTracker,
      CONFIG.TIKTOK_MIN_SECONDS,
      "tiktokTaskStatus",
      "tiktokClaimBtn",
      `ጊዜው ተጠናቋል! ኮድ ${CONFIG.TIKTOK_VERIFY_CODE} አስገብተው 'ቬሪፋይ & ተቀበል' ይጫኑ።`
    );
  });

  claimBtn.addEventListener("click", () => {
    if (state.tiktokClaimed) {
      showToast("የTikTok ታስክ ሽልማት አስቀድሞ ተወስዷል።");
      return;
    }
    if (!tiktokTracker.openedAt) {
      showToast("መጀመሪያ 'TikTok ክፈት' ብለው አካውንቱን ይክፈቱ።");
      return;
    }
    if (!tiktokTracker.verifiedReady) {
      showToast(`እባክዎ ቢያንስ ${CONFIG.TIKTOK_MIN_SECONDS} ሰከንድ ቆይተው ይመለሱ።`);
      return;
    }

    const enteredCode = (codeInput.value || "").trim().toUpperCase();
    if (enteredCode !== CONFIG.TIKTOK_VERIFY_CODE) {
      showToast(`ትክክለኛውን የማረጋገጫ ኮድ (${CONFIG.TIKTOK_VERIFY_CODE}) ያስገቡ።`);
      return;
    }

    state.tiktokClaimed = true;
    state.balance += CONFIG.REWARDS.TIKTOK_FOLLOW;
    state.completedTasksCount += 1;
    saveState();
    renderAll();
    showToast(`+${CONFIG.REWARDS.TIKTOK_FOLLOW.toFixed(2)} HBC ቬሪፋይ ተደርጎ ተሰጥቶዎታል!`);
  });
}

/* ---------------- Ad Direct Link Task ---------------- */
function initAdTask() {
  const openAdBtn = document.getElementById("openAdLinkBtn");
  const claimAdBtn = document.getElementById("claimAdRewardBtn");
  const statusEl = document.getElementById("adTimerStatus");

  openAdBtn.addEventListener("click", () => {
    window.open(CONFIG.AD_DIRECT_LINK, "_blank", "noopener,noreferrer");

    adTracker.readyToClaim = false;
    claimAdBtn.disabled = true;
    adTracker.secondsLeft = CONFIG.AD_WAIT_SECONDS;
    statusEl.textContent = `እባክዎ ${adTracker.secondsLeft} ሰከንድ ይጠብቁ...`;

    clearInterval(adTracker.timer);
    adTracker.timer = setInterval(() => {
      adTracker.secondsLeft -= 1;
      if (adTracker.secondsLeft > 0) {
        statusEl.textContent = `እባክዎ ${adTracker.secondsLeft} ሰከንድ ይጠብቁ...`;
      } else {
        clearInterval(adTracker.timer);
        adTracker.readyToClaim = true;
        claimAdBtn.disabled = false;
        statusEl.textContent = "ዝግጁ ነው! ሽልማትዎን ይቀበሉ።";
      }
    }, 1000);
  });

  claimAdBtn.addEventListener("click", () => {
    if (!adTracker.readyToClaim) {
      showToast("እባክዎ 10 ሰከንድ ይጠብቁ።");
      return;
    }
    adTracker.readyToClaim = false;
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
function bindExclusiveApp(appKey, url, openBtnId, claimBtnId, statusId, codeInputId) {
  const openBtn = document.getElementById(openBtnId);
  const claimBtn = document.getElementById(claimBtnId);
  const codeInput = document.getElementById(codeInputId);
  const tracker = appTracker[appKey];

  openBtn.addEventListener("click", () => {
    if (state.exclusiveAppCompleted) {
      showToast("አስቀድመው አንድ የአፕሊኬሽን ታስክ አጠናቀዋል።");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
    startExternalVerification(
      tracker,
      CONFIG.EXCLUSIVE_APP_MIN_SECONDS,
      statusId,
      claimBtnId,
      `ጊዜው ተጠናቋል! ኮድ ${CONFIG.EXCLUSIVE_APP_CODE} አስገብተው 'ቬሪፋይ አድርግ' ይጫኑ።`
    );
  });

  claimBtn.addEventListener("click", () => {
    if (state.exclusiveAppCompleted) {
      showToast("አስቀድመው አንድ የአፕሊኬሽን ታስክ አጠናቀዋል።");
      return;
    }
    if (!tracker.openedAt) {
      showToast("መጀመሪያ 'አፕ ክፈት' ብለው ሊንኩን ይክፈቱ።");
      return;
    }
    if (!tracker.verifiedReady) {
      showToast(`እባክዎ ቢያንስ ${CONFIG.EXCLUSIVE_APP_MIN_SECONDS} ሰከንድ ቆይተው ይመለሱ።`);
      return;
    }

    const enteredCode = (codeInput.value || "").trim().toUpperCase();
    if (enteredCode !== CONFIG.EXCLUSIVE_APP_CODE) {
      showToast(`ትክክለኛውን የማረጋገጫ ኮድ (${CONFIG.EXCLUSIVE_APP_CODE}) ያስገቡ።`);
      return;
    }

    state.exclusiveAppCompleted = appKey;
    state.balance += CONFIG.REWARDS.EXCLUSIVE_APP;
    state.completedTasksCount += 1;
    saveState();
    renderAll();
    showToast(`+${CONFIG.REWARDS.EXCLUSIVE_APP.toFixed(2)} HBC ቬሪፋይ ተደርጎ ተጨምሯል!`);
  });
}

function initExclusiveAppTasks() {
  bindExclusiveApp(
    "app1",
    CONFIG.EXCLUSIVE_APP_1_URL,
    "openAppTask1Btn",
    "completeAppTask1Btn",
    "appTask1Status",
    "appTask1CodeInput"
  );
  bindExclusiveApp(
    "app2",
    CONFIG.EXCLUSIVE_APP_2_URL,
    "openAppTask2Btn",
    "completeAppTask2Btn",
    "appTask2Status",
    "appTask2CodeInput"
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
    tiktokTracker = { openedAt: null, verifiedReady: false, timer: null };
    appTracker.app1 = { openedAt: null, verifiedReady: false, timer: null };
    appTracker.app2 = { openedAt: null, verifiedReady: false, timer: null };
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

  const tiktokClaimBtn = document.getElementById("tiktokClaimBtn");
  const tiktokStatus = document.getElementById("tiktokTaskStatus");
  const tiktokInput = document.getElementById("tiktokVerifyCodeInput");
  if (state.tiktokClaimed) {
    tiktokClaimBtn.disabled = true;
    tiktokClaimBtn.textContent = "ተወስዷል ✓";
    if (tiktokInput) tiktokInput.disabled = true;
    if (tiktokStatus) tiktokStatus.textContent = "ቬሪፋይ ተደርጓል — +2.00 HBC ተሰጥቷል።";
  } else {
    if (tiktokInput) tiktokInput.disabled = false;
    if (!tiktokTracker.verifiedReady) {
      tiktokClaimBtn.disabled = true;
      tiktokClaimBtn.textContent = "ቬሪፋይ & ተቀበል";
    }
  }

  const open1 = document.getElementById("openAppTask1Btn");
  const claim1 = document.getElementById("completeAppTask1Btn");
  const status1 = document.getElementById("appTask1Status");
  const input1 = document.getElementById("appTask1CodeInput");

  const open2 = document.getElementById("openAppTask2Btn");
  const claim2 = document.getElementById("completeAppTask2Btn");
  const status2 = document.getElementById("appTask2Status");
  const input2 = document.getElementById("appTask2CodeInput");

  if (state.exclusiveAppCompleted === "app1") {
    open1.disabled = true;
    claim1.disabled = true;
    claim1.textContent = "ተጠናቋል ✓";
    if (input1) input1.disabled = true;
    if (status1) status1.textContent = "ቬሪፋይ ተደርጓል — +10.00 HBC ተሰጥቷል።";

    open2.disabled = true;
    claim2.disabled = true;
    claim2.textContent = "ተዘግቷል";
    if (input2) input2.disabled = true;
    if (status2) status2.textContent = "አማራጭ 1 ስለተጠናቀቀ ይህ ተዘግቷል።";
  } else if (state.exclusiveAppCompleted === "app2") {
    open1.disabled = true;
    claim1.disabled = true;
    claim1.textContent = "ተዘግቷል";
    if (input1) input1.disabled = true;
    if (status1) status1.textContent = "አማራጭ 2 ስለተጠናቀቀ ይህ ተዘግቷል።";

    open2.disabled = true;
    claim2.disabled = true;
    claim2.textContent = "ተጠናቋል ✓";
    if (input2) input2.disabled = true;
    if (status2) status2.textContent = "ቬሪፋይ ተደርጓል — +10.00 HBC ተሰጥቷል።";
  } else {
    open1.disabled = false;
    open2.disabled = false;
    if (input1) input1.disabled = false;
    if (input2) input2.disabled = false;
    if (!appTracker.app1.verifiedReady) claim1.disabled = true;
    if (!appTracker.app2.verifiedReady) claim2.disabled = true;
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
