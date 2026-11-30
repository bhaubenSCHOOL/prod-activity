// js script that handles all the logic for the popup, including rendering the time left and updating the state based on user activity

const BALANCE_KEY = "rewardSeconds";
const LAST_KEY = "lastCheckpoint";
const STATE_KEY = "lastState";
const START_BALANCE = 1800;
const LOW_SECONDS = 60; 

const timeEl = document.getElementById("time");
let snap = { balance: START_BALANCE, last: Date.now(), state: "idle" };

function render(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  timeEl.textContent = `${m}:${String(s).padStart(2, "0")}`;
  timeEl.classList.toggle("low", seconds <= LOW_SECONDS);
}

function live() {
  const rate = snap.state === "productive" ? 1 : snap.state === "unproductive" ? -1 : 0;
  return Math.max(0, Math.round(snap.balance + rate * (Date.now() - snap.last) / 1000));
}

async function load() {
  const d = await chrome.storage.local.get({
    [BALANCE_KEY]: START_BALANCE,
    [LAST_KEY]: Date.now(),
    [STATE_KEY]: "idle"
  });
  snap = { balance: d[BALANCE_KEY], last: d[LAST_KEY], state: d[STATE_KEY] };
  render(live());
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local") load();
});

setInterval(() => render(live()), 1000);
load();
