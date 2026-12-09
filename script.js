const CONFIG = {
  STORAGE_KEY: "one_habesha_coin_state_v2",
  OWNER_PIN: "2026",
  BIRR_RATE: 3,
  TELEGRAM_CHANNEL_URL: "https://t.me/HABESHA_COIN_REWARD",
  TELEGRAM_CHANNEL_LABEL: "@HABESHA_COIN_REWARD",
  AD_DIRECT_LINK: "https://arwf.org/4/22fede62b839a34aba9d2a973e166aa9",
  EXCLUSIVE_APP_1_URL: "https://arwf.org/4/22fede62b839a34aba9d2a973e166aa9",
  EXCLUSIVE_APP_2_URL: "https://arwf.org/4/22fede62b839a34aba9d2a973e166aa9",
  TG_MIN_SECONDS: 8,
  TIKTOK_MIN_SECONDS: 8,
  AD_WAIT_SECONDS: 10,
  EXCLUSIVE_APP_MIN_SECONDS: 12,
  REWARDS: {
    DAILY_CHECKIN: 0.5,
    TELEGRAM_JOIN: 1.5,
    TIKTOK_FOLLOW: 2.0,
    AD_VIEW: 0.2,
    EXCLUSIVE_APP: 10.0,
    REFERRAL_BONUS: 1.0
  }
};

function createDefaultState() {
  return {
    userId: `HBC-${Math.floor(1000 + Math.random() * 9000)}`,
    balance: 0,
    referrals: 0,
    referralEarned: 0,
    invitedBy: null,
    completedTasksCount: 0,
    lastCheckinDate: null,
    tgClaimed: false,
    tiktokClaimed: false,
    exclusiveAppCompleted: null,
    withdrawals: []
  };
}

let state = loadState();
let activeTimers = { tg: null, tiktok: null, ad: null, app1: null, app2: null };
let secretTapCount = 0;
let secretTapResetTimer = null;

function loadState() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
    return raw ? { ...createDefaultState(), ...JSON.parse(raw) } : createDefaultState();
  } catch {
    return createDefaultState();
  }
}

function saveState() {
  localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
}

function showToast(msg) {
  const toast = document.getElementById("toastBox");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.add("hidden"), 2800);
}

function todayStr() { return new Date().toISOString().slice(0, 10); }
function fmt(n) { return `${Number(n || 0).toFixed(2)} HBC`; }
function fmtBirr(hbc) { return `${(Number(hbc || 0) * CONFIG.BIRR_RATE).toFixed(2)} ብር`; }
function refLink() { return `${window.location.origin}${window.location.pathname}?ref=${encodeURIComponent(state.userId)}`; }

function initReferralCapture() {
  const params = new URLSearchParams(window.location.search);
  const refCode = (params.get("ref") || "").trim();
  if (refCode && refCode !== state.userId && !state.invitedBy) {
    state.invitedBy = refCode;
    state.referrals += 1;
    state.referralEarned += CONFIG.REWARDS.REFERRAL_BONUS;
    state.balance += CONFIG.REWARDS.REFERRAL_BONUS;
    saveState();
  }
}

function initNavigation() {
  const btns = document.querySelectorAll(".nav-btn");
  const views = document.querySelectorAll(".tab-view");
  btns.forEach((btn) => btn.addEventListener("click", () => {
    btns.forEach((b) => b.classList.toggle("active", b === btn));
    views.forEach((v) => v.classList.toggle("active", v.id === btn.dataset.tab));
  }));
}

function runCountdown(key, sec, statusEl, onDone) {
  clearInterval(activeTimers[key]);
  let left = sec;
  statusEl.textContent = `ታስኩ እየተሰራ ነው... ${left}s`;
  activeTimers[key] = setInterval(() => {
    left -= 1;
    if (left > 0) statusEl.textContent = `ታስኩ እየተሰራ ነው... ${left}s`;
    else {
      clearInterval(activeTimers[key]);
      activeTimers[key] = null;
      onDone();
    }
  }, 1000);
}

function initTasks() {
  const tgOpenBtn = document.getElementById("tgOpenBtn");
  tgOpenBtn.href = CONFIG.TELEGRAM_CHANNEL_URL;
  document.getElementById("tgChannelTitle").textContent = `ቴሌግራም ቻናል ይቀላቀሉ (${CONFIG.TELEGRAM_CHANNEL_LABEL})`;

  document.getElementById("dailyCheckinBtn").addEventListener("click", () => {
    if (state.lastCheckinDate === todayStr()) return showToast("የዛሬ ቼክ-ኢን ተወስዷል።");
    state.lastCheckinDate = todayStr();
    state.balance += CONFIG.REWARDS.DAILY_CHECKIN;
    state.completedTasksCount += 1;
    saveState(); renderAll();
    showToast("+0.50 HBC በራሱ ተጨምሯል!");
  });

  tgOpenBtn.addEventListener("click", () => {
    if (state.tgClaimed || activeTimers.tg) return;
    runCountdown("tg", CONFIG.TG_MIN_SECONDS, document.getElementById("tgTaskStatus"), () => {
      if (state.tgClaimed) return;
      state.tgClaimed = true;
      state.balance += CONFIG.REWARDS.TELEGRAM_JOIN;
      state.completedTasksCount += 1;
      saveState(); renderAll();
      showToast("+1.50 HBC በራሱ ተጨምሯል!");
    });
  });

  document.getElementById("tiktokOpenBtn").addEventListener("click", () => {
    if (state.tiktokClaimed || activeTimers.tiktok) return;
    runCountdown("tiktok", CONFIG.TIKTOK_MIN_SECONDS, document.getElementById("tiktokTaskStatus"), () => {
      if (state.tiktokClaimed) return;
      state.tiktokClaimed = true;
      state.balance += CONFIG.REWARDS.TIKTOK_FOLLOW;
      state.completedTasksCount += 1;
      saveState(); renderAll();
      showToast("+2.00 HBC በራሱ ተጨምሯል!");
    });
  });

  document.getElementById("openAdLinkBtn").addEventListener("click", () => {
    if (activeTimers.ad) return;
    window.open(CONFIG.AD_DIRECT_LINK, "_blank", "noopener,noreferrer");
    const st = document.getElementById("adTimerStatus");
    runCountdown("ad", CONFIG.AD_WAIT_SECONDS, st, () => {
      state.balance += CONFIG.REWARDS.AD_VIEW;
      state.completedTasksCount += 1;
      saveState(); renderAll();
      st.textContent = "ተጠናቋል! እንደገና ለማየት ይጫኑ።";
      showToast("+0.20 HBC በራሱ ተጨምሯል!");
    });
  });

  const bindApp = (key, url, btnId, stId) => {
    document.getElementById(btnId).addEventListener("click", () => {
      if (state.exclusiveAppCompleted || activeTimers[key]) return;
      window.open(url, "_blank", "noopener,noreferrer");
      runCountdown(key, CONFIG.EXCLUSIVE_APP_MIN_SECONDS, document.getElementById(stId), () => {
        if (state.exclusiveAppCompleted) return;
        state.exclusiveAppCompleted = key;
        state.balance += CONFIG.REWARDS.EXCLUSIVE_APP;
        state.completedTasksCount += 1;
        saveState(); renderAll();
        showToast("+10.00 HBC በራሱ ተጨምሯል!");
      });
    });
  };
  bindApp("app1", CONFIG.EXCLUSIVE_APP_1_URL, "openAppTask1Btn", "appTask1Status");
  bindApp("app2", CONFIG.EXCLUSIVE_APP_2_URL, "openAppTask2Btn", "appTask2Status");
}

function initReferralsAndWallet() {
  const methodSelect = document.getElementById("withdrawMethod");
  const telebirrNameGroup = document.getElementById("telebirrNameGroup");
  const telebirrNameInput = document.getElementById("telebirrFullName");

  const syncTelebirrNameField = () => {
    const isTelebirr = methodSelect.value === "Telebirr";
    telebirrNameGroup.classList.toggle("hidden", !isTelebirr);
    telebirrNameInput.required = isTelebirr;
  };

  methodSelect.addEventListener("change", syncTelebirrNameField);
  syncTelebirrNameField();

  document.getElementById("copyRefBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(refLink()); } catch {
      const inp = document.getElementById("referralLinkInput"); inp.select(); document.execCommand("copy");
    }
    showToast("ሊንክ ኮፒ ተደርጓል!");
  });

  document.getElementById("shareRefBtn").addEventListener("click", async () => {
    const link = refLink();
    if (navigator.share) {
      try { await navigator.share({ title: "One Habesha Coin", text: link, url: link }); return; } catch {}
    }
    try { await navigator.clipboard.writeText(link); } catch {}
    showToast("ሊንክ ኮፒ ተደርጓል፤ ያጋሩ!");
  });

  document.getElementById("withdrawForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const method = methodSelect.value;
    const recipientName = method === "Telebirr" ? telebirrNameInput.value.trim() : "";
    const address = document.getElementById("withdrawAddress").value.trim();
    const amount = parseFloat(document.getElementById("withdrawAmount").value);

    if (method === "Telebirr" && !recipientName) {
      return showToast("እባክዎ የቴሌብር ተቀባይ ሙሉ ስም ያስገቡ።");
    }
    if (!address || isNaN(amount) || amount <= 0) return showToast("ትክክለኛ መረጃ ያስገቡ።");
    if (amount > state.balance) return showToast("በቂ ቀሪ ሂሳብ የለዎትም።");

    state.balance -= amount;
    state.withdrawals.unshift({
      id: `WD-${Date.now()}`,
      userId: state.userId,
      method,
      recipientName,
      address,
      amount,
      status: "Pending"
    });
    saveState();
    e.target.reset();
    syncTelebirrNameField();
    renderAll();
    showToast("ጥያቄዎ ተልኳል (Pending)።");
  });
}

function initOwner() {
  const uidEl = document.getElementById("profileUserId");
  const panel = document.getElementById("ownerPanelSection");
  const modal = document.getElementById("ownerLoginModal");
  const loginForm = document.getElementById("ownerLoginForm");
  const pinInput = document.getElementById("ownerPinInput");
  const cancelBtn = document.getElementById("cancelOwnerLoginBtn");

  const openLoginBox = () => {
    pinInput.value = "";
    modal.classList.remove("hidden");
    setTimeout(() => pinInput.focus(), 50);
  };

  const closeLoginBox = () => {
    modal.classList.add("hidden");
    pinInput.value = "";
  };

  uidEl.addEventListener("click", () => {
    secretTapCount += 1;
    clearTimeout(secretTapResetTimer);
    secretTapResetTimer = setTimeout(() => { secretTapCount = 0; }, 2000);
    if (secretTapCount >= 5) {
      secretTapCount = 0;
      openLoginBox();
    }
  });

  cancelBtn.addEventListener("click", closeLoginBox);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeLoginBox();
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (pinInput.value.trim() === CONFIG.OWNER_PIN) {
      closeLoginBox();
      panel.classList.remove("hidden");
      renderAll();
      showToast("Owner Setting ተከፍቷል።");
    } else {
      showToast("የተሳሳተ PIN!");
    }
  });

  document.getElementById("closeOwnerPanelBtn").addEventListener("click", () => panel.classList.add("hidden"));
  document.getElementById("ownerResetDataBtn").addEventListener("click", () => {
    if (!confirm("ወደ 0 ሪሴት ይደረግ?")) return;
    localStorage.removeItem(CONFIG.STORAGE_KEY);
    state = createDefaultState();
    Object.keys(activeTimers).forEach((k) => { clearInterval(activeTimers[k]); activeTimers[k] = null; });
    saveState(); renderAll(); showToast("ሪሴት ተደርጓል።");
  });
}

function renderAll() {
  const b = fmt(state.balance);
  const birrStr = fmtBirr(state.balance);

  document.getElementById("headerBalanceText").textContent = b;
  document.getElementById("homeBalanceAmount").textContent = b;
  document.getElementById("birrEquivalentText").textContent =
    `ወደ ኢትዮጵያ ብር ሲቀየር፦ ${birrStr} (ETB) (1 HBC = ${CONFIG.BIRR_RATE}.00 ብር)`;

  document.getElementById("profileBalance").textContent = b;
  document.getElementById("profileBirrValue").textContent = `${birrStr} (ETB)`;
  document.getElementById("profileInvitedBy").textContent = state.invitedBy || "በቀጥታ የገባ";
  document.getElementById("profileReferralEarned").textContent = fmt(state.referralEarned);
  document.getElementById("profileTasksCount").textContent = state.completedTasksCount;

  document.getElementById("homeReferralCount").textContent = state.referrals;
  document.getElementById("referralCountText").textContent = state.referrals;
  document.getElementById("homeCompletedTasks").textContent = state.completedTasksCount;
  document.getElementById("profileUserId").textContent = state.userId;
  document.getElementById("referralLinkInput").value = refLink();

  const chkBtn = document.getElementById("dailyCheckinBtn");
  const chkSt = document.getElementById("checkinStatusText");
  chkBtn.disabled = state.lastCheckinDate === todayStr();
  chkSt.textContent = chkBtn.disabled ? "የዛሬ ቼክ-ኢን ተጠናቋል።" : "ዛሬ ቼክ-ኢን ማድረግ ይችላሉ";

  const tgBtn = document.getElementById("tgOpenBtn");
  if (state.tgClaimed) {
    tgBtn.textContent = "ተጠናቋል ✓ (+1.50 HBC)";
    document.getElementById("tgTaskStatus").textContent = "ተጠናቋል — +1.50 HBC ተጨምሯል።";
  }

  const ttBtn = document.getElementById("tiktokOpenBtn");
  if (state.tiktokClaimed) {
    ttBtn.textContent = "ተጠናቋል ✓ (+2.00 HBC)";
    document.getElementById("tiktokTaskStatus").textContent = "ተጠናቋል — +2.00 HBC ተጨምሯል።";
  }

  const o1 = document.getElementById("openAppTask1Btn");
  const o2 = document.getElementById("openAppTask2Btn");
  if (state.exclusiveAppCompleted === "app1") {
    o1.disabled = true; o1.textContent = "ተጠናቋል ✓ (+10.00 HBC)";
    o2.disabled = true; o2.textContent = "ተዘግቷል";
  } else if (state.exclusiveAppCompleted === "app2") {
    o1.disabled = true; o1.textContent = "ተዘግቷል";
    o2.disabled = true; o2.textContent = "ተጠናቋል ✓ (+10.00 HBC)";
  } else {
    o1.disabled = false; o2.disabled = false;
  }

  const histEl = document.getElementById("withdrawHistoryList");
  histEl.innerHTML = state.withdrawals.length
    ? state.withdrawals.map((w) => {
        const namePart = w.recipientName ? ` • ${w.recipientName}` : "";
        return `<div class="history-item"><div><strong>${fmt(w.amount)}</strong> (${fmtBirr(w.amount)}) • ${w.method}${namePart}<div class="helper-text">${w.address}</div></div><span class="status-badge status-${w.status.toLowerCase()}">${w.status}</span></div>`;
      }).join("")
    : `<p class="helper-text">እስካሁን የማውጫ ጥያቄ የለም።</p>`;

  const ownEl = document.getElementById("ownerWithdrawalsList");
  ownEl.innerHTML = state.withdrawals.length
    ? state.withdrawals.map((w) => {
        const nameLine = w.recipientName ? `<div class="helper-text">ስም: <strong>${w.recipientName}</strong></div>` : "";
        return `<div class="history-item owner-item"><div><strong>${w.userId}</strong> • <strong>${fmt(w.amount)}</strong> (${fmtBirr(w.amount)})${nameLine}<div class="helper-text">${w.method}: ${w.address} (${w.status})</div></div><div class="owner-actions"><button type="button" class="btn btn-small btn-approve" data-id="${w.id}" data-act="Approved">Approve</button><button type="button" class="btn btn-small btn-reject" data-id="${w.id}" data-act="Rejected">Reject</button></div></div>`;
      }).join("")
    : `<p class="helper-text">ምንም ጥያቄ የለም።</p>`;

  ownEl.querySelectorAll("button[data-id]").forEach((btn) => btn.addEventListener("click", () => {
    const item = state.withdrawals.find((x) => x.id === btn.dataset.id);
    if (!item) return;
    if (item.status === "Pending" && btn.dataset.act === "Rejected") state.balance += item.amount;
    item.status = btn.dataset.act;
    saveState(); renderAll(); showToast(`ጥያቄው ${item.status} ሆኗል።`);
  }));
}

document.addEventListener("DOMContentLoaded", () => {
  initReferralCapture();
  initNavigation();
  initTasks();
  initReferralsAndWallet();
  initOwner();
  renderAll();
});
