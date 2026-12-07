// ====== CONFIGURATION (በቀላሉ እዚህ መቀየር ትችላለህ) ======
const CONFIG = {
  COIN_TO_ETB: 3,                                      // 1 HBC = 3 ብር
  DAILY_REWARD: 0.5,                                   // ዕለታዊ ጉርሻ
  INVITE_REWARD: 1.0,                                  // ለአንድ ግብዣ
  TG_TASK_1_REWARD: 1.0,                               // ቻናል 1 ታስክ
  TG_TASK_2_REWARD: 1.0,                               // ቻናል 2 ታስክ
  AD_TASK_REWARD: 0.1,                                 // የማስታወቂያ ታስክ
  MIN_WITHDRAW_HBC: 50,                                // ዝቅተኛ ማውጫ 50 HBC
  REQUIRED_INVITES: 20,                                // 50 HBC ከሞላ በኋላ የሚጠየቅ 20 ሰው
  TELEGRAM_URL_1: "https://t.me/MAKEMONEYETB",         // የመጀመሪያው የቴሌግራም ቻናል ሊንክ
  TELEGRAM_URL_2: "https://t.me/HABESHA_COIN_REWARD",  // ሁለተኛው የቴሌግራም ቻናል ሊንክ
  AD_DIRECT_LINK: "https://example.com"                // የ Adsterra / Monetag Direct Link እዚህ ያስገቡ
};

// ====== STATE MANAGEMENT ======
let state = JSON.parse(localStorage.getItem("hbc_user_state")) || {
  userId: "HBC" + Math.floor(100000 + Math.random() * 900000),
  balance: 0,
  invites: 0,
  lastDaily: null,
  tg1Joined: false,
  tg2Joined: false
};

let vpnDetected = false;

function saveState() {
  localStorage.setItem("hbc_user_state", JSON.stringify(state));
  updateUI();
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.style.display = "block";
  setTimeout(() => {
    toast.style.display = "none";
  }, 3000);
}

// ====== BOTTOM TAB NAVIGATION ======
function switchTab(tabName) {
  document.getElementById("tab-home").classList.remove("active");
  document.getElementById("tab-task").classList.remove("active");
  document.getElementById("tab-profile").classList.remove("active");

  document.getElementById("navHomeBtn").classList.remove("active");
  document.getElementById("navTaskBtn").classList.remove("active");
  document.getElementById("navProfileBtn").classList.remove("active");

  if (tabName === "home") {
    document.getElementById("tab-home").classList.add("active");
    document.getElementById("navHomeBtn").classList.add("active");
  } else if (tabName === "task") {
    document.getElementById("tab-task").classList.add("active");
    document.getElementById("navTaskBtn").classList.add("active");
  } else if (tabName === "profile") {
    document.getElementById("tab-profile").classList.add("active");
    document.getElementById("navProfileBtn").classList.add("active");
  }
}

// ====== BASIC ANTI-VPN CHECK ======
function checkVPN() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== "Africa/Addis_Ababa" && tz !== "Africa/Nairobi") {
      vpnDetected = true;
      const banner = document.getElementById("vpnBanner");
      if (banner) banner.style.display = "block";
    }
  } catch (e) {}
}

function blockIfVPN() {
  if (vpnDetected) {
    showToast("❌ VPN እየተጠቀሙ ነው! እባክዎ VPN ያጥፉ።");
    return true;
  }
  return false;
}

// ====== UI UPDATE ======
function updateUI() {
  const hbc = Number(state.balance.toFixed(2));
  const etb = (hbc * CONFIG.COIN_TO_ETB).toFixed(2);

  document.getElementById("hbcBalance").textContent = hbc;
  document.getElementById("etbBalance").textContent = etb;
  document.getElementById("withdrawEtbText").textContent = etb;
  document.getElementById("inviteCountDisplay").textContent = state.invites;

  const pct = Math.min(100, Math.round((hbc / CONFIG.MIN_WITHDRAW_HBC) * 100));
  document.getElementById("progressBar").style.width = pct + "%";
  document.getElementById("progressPercent").textContent = pct + "%";

  const baseUrl = window.location.origin + window.location.pathname;
  document.getElementById("inviteLink").value = `${baseUrl}?ref=${state.userId}`;

  const today = new Date().toDateString();
  const dailyBtn = document.getElementById("dailyBtn");
  if (state.lastDaily === today) {
    dailyBtn.disabled = true;
    dailyBtn.textContent = "✅ የዛሬውን ወስደዋል (ነገ ይመለሱ)";
  } else {
    dailyBtn.disabled = false;
    dailyBtn.textContent = `የዛሬውን ${CONFIG.DAILY_REWARD} HBC ውሰድ`;
  }

  const tg1Btn = document.getElementById("tgTask1Btn");
  if (state.tg1Joined) {
    tg1Btn.disabled = true;
    tg1Btn.textContent = "✅ ተጠናቋል";
  } else {
    tg1Btn.disabled = false;
    tg1Btn.textContent = "ጆይን በል";
  }

  const tg2Btn = document.getElementById("tgTask2Btn");
  if (state.tg2Joined) {
    tg2Btn.disabled = true;
    tg2Btn.textContent = "✅ ተጠናቋል";
  } else {
    tg2Btn.disabled = false;
    tg2Btn.textContent = "ጆይን በል";
  }

  // Profile Tab Sync
  const doneCount = (state.tg1Joined ? 1 : 0) + (state.tg2Joined ? 1 : 0);
  document.getElementById("profileUserId").textContent = state.userId;
  document.getElementById("profileHbc").textContent = `${hbc} HBC`;
  document.getElementById("profileEtb").textContent = `${etb} ብር`;
  document.getElementById("profileInvites").textContent = state.invites;
  document.getElementById("profileTgDone").textContent = `${doneCount} / 2`;
}

// ====== ACTIONS ======
function claimDaily() {
  if (blockIfVPN()) return;
  const today = new Date().toDateString();
  if (state.lastDaily === today) return;

  state.balance += CONFIG.DAILY_REWARD;
  state.lastDaily = today;
  saveState();
  showToast(`🎉 +${CONFIG.DAILY_REWARD} HBC ዕለታዊ ጉርሻ አግኝተዋል!`);
}

function runTelegramTask(channelNum) {
  if (blockIfVPN()) return;

  const isJoined = channelNum === 1 ? state.tg1Joined : state.tg2Joined;
  if (isJoined) return;

  const url = channelNum === 1 ? CONFIG.TELEGRAM_URL_1 : CONFIG.TELEGRAM_URL_2;
  const btnId = channelNum === 1 ? "tgTask1Btn" : "tgTask2Btn";
  const reward = channelNum === 1 ? CONFIG.TG_TASK_1_REWARD : CONFIG.TG_TASK_2_REWARD;

  window.open(url, "_blank");
  const btn = document.getElementById(btnId);
  btn.disabled = true;
  btn.textContent = "በማረጋገጥ ላይ...";

  setTimeout(() => {
    if (channelNum === 1) {
      state.tg1Joined = true;
    } else {
      state.tg2Joined = true;
    }
    state.balance += reward;
    saveState();
    showToast(`🎉 ቻናል ${channelNum} ስለተቀላቀሉ +${reward} HBC ተሰጥቶዎታል!`);
  }, 5000);
}

function watchAdTask() {
  if (blockIfVPN()) return;
  window.open(CONFIG.AD_DIRECT_LINK, "_blank");

  const btn = document.getElementById("adTaskBtn");
  btn.disabled = true;
  let sec = 10;
  btn.textContent = `ይጠብቁ (${sec}s)`;

  const timer = setInterval(() => {
    sec--;
    btn.textContent = `ይጠብቁ (${sec}s)`;
    if (sec <= 0) {
      clearInterval(timer);
      btn.disabled = false;
      btn.textContent = "ማስታወቂያ እይ";
      state.balance += CONFIG.AD_TASK_REWARD;
      saveState();
      showToast(`🎉 ማስታወቂያ ስላዩ +${CONFIG.AD_TASK_REWARD} HBC አግኝተዋል!`);
    }
  }, 1000);
}

function copyInvite() {
  const input = document.getElementById("inviteLink");
  input.select();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(input.value).catch(() => {});
  } else {
    document.execCommand("copy");
  }
  showToast("📋 የመጋበዣ ሊንክ ተኮርጇል!");
}

// ====== WITHDRAWAL 2-STEP LOGIC ======
function handleWithdrawClick() {
  if (blockIfVPN()) return;

  const criteriaBox = document.getElementById("criteriaBox");
  const withdrawForm = document.getElementById("withdrawForm");

  if (state.balance < CONFIG.MIN_WITHDRAW_HBC) {
    criteriaBox.style.display = "none";
    withdrawForm.style.display = "none";
    const needed = (CONFIG.MIN_WITHDRAW_HBC - state.balance).toFixed(1);
    showToast(`⚠️ ገንዘብ ለማውጣት መጀመሪያ 50 HBC መሙላት አለብዎት (${needed} HBC ይቀርዎታል)።`);
    return;
  }

  if (state.invites < CONFIG.REQUIRED_INVITES) {
    criteriaBox.style.display = "block";
    withdrawForm.style.display = "none";
    showToast(`🔒 50 HBC ሞልተዋል! አሁን 20 ሰው ኢንቫይት ያድርጉ (${state.invites}/20)።`);
    return;
  }

  criteriaBox.style.display = "none";
  withdrawForm.style.display = "flex";
  showToast("✅ ሁሉንም መስፈርት አሟልተዋል! የክፍያ መረጃዎን ያስገቡ።");
}

function submitWithdraw() {
  const acc = document.getElementById("payAccount").value.trim();
  const method = document.getElementById("payMethod").value;
  if (!acc) {
    showToast("⚠️ እባክዎ የቴሌብር ወይም የባንክ ቁጥርዎን ያስገቡ!");
    return;
  }
  const amountEtb = (state.balance * CONFIG.COIN_TO_ETB).toFixed(2);
  alert(`ጥያቄዎ በተሳካ ሁኔታ ተልኳል!\n\nመጠን: ${state.balance} HBC (${amountEtb} ብር)\nመንገድ: ${method}\nአካውንት: ${acc}`);
  state.balance = 0;
  saveState();
  document.getElementById("withdrawForm").style.display = "none";
}

// ====== TEST FUNCTIONS ======
function addTestCoins(amt) {
  state.balance += amt;
  saveState();
}

function simulateInvite() {
  state.invites += 1;
  state.balance += CONFIG.INVITE_REWARD;
  saveState();
  showToast(`👥 1 ሰው ተጋብዟል (+1 HBC)! ጠቅላላ: ${state.invites}`);
}

function resetAll() {
  localStorage.removeItem("hbc_user_state");
  location.reload();
}

// ====== BIND EVENTS SAFELY ======
document.addEventListener("DOMContentLoaded", () => {
  checkVPN();
  updateUI();

  document.getElementById("navHomeBtn").addEventListener("click", () => switchTab("home"));
  document.getElementById("navTaskBtn").addEventListener("click", () => switchTab("task"));
  document.getElementById("navProfileBtn").addEventListener("click", () => switchTab("profile"));

  document.getElementById("dailyBtn").addEventListener("click", claimDaily);
  document.getElementById("tgTask1Btn").addEventListener("click", () => runTelegramTask(1));
  document.getElementById("tgTask2Btn").addEventListener("click", () => runTelegramTask(2));
  document.getElementById("adTaskBtn").addEventListener("click", watchAdTask);
  document.getElementById("copyInviteBtn").addEventListener("click", copyInvite);
  document.getElementById("withdrawBtn").addEventListener("click", handleWithdrawClick);
  document.getElementById("submitWithdrawBtn").addEventListener("click", submitWithdraw);

  document.getElementById("addTestCoinsBtn").addEventListener("click", () => addTestCoins(10));
  document.getElementById("simulateInviteBtn").addEventListener("click", simulateInvite);
  document.getElementById("resetAllBtn").addEventListener("click", resetAll);
});
