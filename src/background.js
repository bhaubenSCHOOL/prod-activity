console.log("ProdActivity worker service started!");

const PRODUCTIVE_SITES = [
    "www.google.com",
    "boilerexams.com",
    "purdue.brightspace.com"
];

function isProductive(url) {
    if (typeof url !== "string") {
        return false;
    }

    try {
        const HOST = new URL(url).hostname;
        return PRODUCTIVE_SITES.includes(HOST);

    } catch {
        return false;
    }
}

async function checkActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab) return null;
  console.log(tab?.url, isProductive(tab?.url) ? "productive" : "unproductive");
  return tab;
}

chrome.tabs.onActivated.addListener(checkActiveTab);
chrome.tabs.onUpdated.addListener((id, info) => {
  if (info.status === "complete") checkActiveTab();
});

const BALANCE_KEY = "rewardSeconds";
const ALARM_NAME = "tick";
const START_COUNT = 1800; // 30 minutes, all in seconds for easier math
const TICK_SECONDS = 30;

async function getBalance() {
    const data = await chrome.storage.local.get({ [BALANCE_KEY]: START_COUNT });
    return data[BALANCE_KEY];
}

async function setBalance(value) {
    await chrome.storage.local.set({ [BALANCE_KEY]: value });
}

async function ensureAlarm() {
    const existing = await chrome.alarms.get(ALARM_NAME);
    if (!existing) {
        chrome.alarms.create(ALARM_NAME, { periodInMinutes: TICK_SECONDS / 60 });
    }
}

chrome.runtime.onInstalled.addListener(async () => {
    const data = await chrome.storage.local.get(BALANCE_KEY);
    if (data[BALANCE_KEY] === undefined) {
        await setBalance(START_COUNT);
    }
    await ensureAlarm();
});

chrome.runtime.onStartup.addListener(ensureAlarm);

chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !==  ALARM_NAME) return;

    const tab = await checkActiveTab();
    if (!tab) return;

    const productive = isProductive(tab.url);
    const balance = await getBalance();
    const newBalance = productive ? balance : Math.max(0, balance - TICK_SECONDS);
    await setBalance(newBalance);
    console.log(`Tick: ${productive ? "productive" : "unproductive"}, ${balance} -> ${newBalance}`);

    if (newBalance === 0) { 
        triggerLockout();
    }
});

function triggerLockout() {
    console.log("Lockout triggered!");
}

