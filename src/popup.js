const BALANCE_KEY = "rewardSeconds";   // must match background.js
const START_BALANCE = 1800;            // fallback if nothing is stored yet
const LOW_SECONDS = 60;                // red in the last minute

const timeEl = document.getElementById("time");

function render(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  timeEl.textContent = `${m}:${String(s).padStart(2, "0")}`;
  timeEl.classList.toggle("low", seconds <= LOW_SECONDS);
}

async function load() {
  const data = await chrome.storage.local.get({ [BALANCE_KEY]: START_BALANCE });
  render(data[BALANCE_KEY]);
}

// Update live while the popup is open.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[BALANCE_KEY]) {
    render(changes[BALANCE_KEY].newValue);
  }
});

load();