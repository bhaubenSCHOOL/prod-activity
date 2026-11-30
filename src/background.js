console.log("ProdActivity worker service started!");
importScripts("problems.js");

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


async function reinjectIfLocked(tabId) {
    if (await isLocked()) await showOverlay(tabId);
}

chrome.tabs.onActivated.addListener(async (info) => {
    await checkActiveTab();
    await reinjectIfLocked(info.tabId);
});

chrome.tabs.onUpdated.addListener(async (tabId, info) => {
  if (info.status === "complete") {
    await checkActiveTab();
    await reinjectIfLocked(tabId);
  } 
});

const BALANCE_KEY = "rewardSeconds";
const ALARM_NAME = "tick";
const BALANCE = 1800; // 30 minutes, all in seconds for easier math
const TICK_SECONDS = 30;
const LOCKED_KEY = "locked";
const REWARD_SECONDS = 300;
const WRONG_ANSWER_PENALTY = 60;
const MIN_REWARD_SECONDS = 30;
const WRONG_KEY = "wrongCount";

async function setLocked(value) {
    await chrome.storage.local.set({ [LOCKED_KEY]: value });
}

async function isLocked() {
    const data = await chrome.storage.local.get({ [LOCKED_KEY]: false });
    return data[LOCKED_KEY];
}

async function getBalance() {
    const data = await chrome.storage.local.get({ [BALANCE_KEY]: BALANCE });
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
        await setBalance(BALANCE);
    }
    await ensureAlarm();
});

chrome.runtime.onStartup.addListener(ensureAlarm);

chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !==  ALARM_NAME) return;
    if (await isLocked()) return;

    const tab = await checkActiveTab();
    if (!tab) return;

    const productive = isProductive(tab.url);
    const balance = await getBalance();
    const newBalance = productive ? balance + TICK_SECONDS : Math.max(0, balance - TICK_SECONDS);
    await setBalance(newBalance);
    console.log(`Tick: ${productive ? "productive" : "unproductive"}, ${balance} -> ${newBalance}`);

    if (newBalance === 0) { 
        await triggerLockout(tab);
    }
});


async function setProblemIndex(index) {
    await chrome.storage.local.set({ problemIndex: index });
}

async function getProblemIndex() {
    const data = await chrome.storage.local.get({ problemIndex: 0 });
    return data.problemIndex;
}   

function buildOverlay(questionText) {
    if (document.getElementById("prod-activity-overlay")) return;
    
    const overlay = document.createElement("div");
    overlay.id = "prod-activity-overlay";
    overlay.style.cssText = 
        "position:fixed;inset:0;z-index:2147483647;background:#111;color:#fff;" +
        "display:flex;flex-direction:column;align-items:center;justify-content:center;" +
        "font-family:sans-serif;padding:24px;";
    
    const heading = document.createElement("h1");
    heading.textContent = "Out of time, answer this question to continue!"; 

    const question = document.createElement("pre");
    question.textContent = questionText;
    question.style.cssText = 
        "white-space:pre-wrap;font-family:inherit;font-size:18px;max-width:700px;margin:16px 0;";

    const input = document.createElement("input");
    input.maxLength = 1;
    input.placeholder = "A-E";
    input.style.cssText = "font-size:20px;width:80px;text-align:center;padding:6px;";

    const button = document.createElement("button");
    button.textContent = "Submit";
    button.style.cssText = "font-size:18px;padding:6px 16px;margin-top:12px;";

    const message = document.createElement("div");
    message.style.cssText = "margin-top:12px;color:#ff6b6b;min-height:24px;";


    const submit = () => {
        chrome.runtime.sendMessage({ type: "answer", value: input.value }, (response) => {
            if (response && response.correct) {
                overlay.remove();
            } else {
                message.textContent = "Wrong. Try again.";
                input.value = "";
                input.focus();
            }
        });
    };

    button.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") submit();
    });

    overlay.append(heading, question, input, button, message);
    document.documentElement.appendChild(overlay);
    input.focus();
}

async function getWrongCount() {
    const data = await chrome.storage.local.get({ [WRONG_KEY]: 0 });
    return data[WRONG_KEY];
}

async function setWrongCount(value) {
    await chrome.storage.local.set({ [WRONG_KEY]: value });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type !== "answer") return;

    (async () => {
        if (!(await isLocked())) {
            sendResponse({ correct: true });
            return;
        }

        const problem = PROBLEMS[await getProblemIndex()];
        const given = String(message.value ?? "").trim().toUpperCase();
        const wrongCount = await getWrongCount();

        if (given === problem.answer) {
            const reward = Math.max(MIN_REWARD_SECONDS, REWARD_SECONDS - wrongCount * WRONG_ANSWER_PENALTY);
            await setBalance(await getBalance() + reward);
            await setWrongCount(0);
            await setLocked(false);
            console.log(`Correct answer! Rewarded ${reward} seconds.`);
            sendResponse({ correct: true });
        } else {
            await setWrongCount(wrongCount + 1);
            console.log(`Wrong answer. Wrong count: ${wrongCount + 1}`);
            sendResponse({ correct: false });
        }
    })();

    return true; // Keep the message channel open for async response
});


async function showOverlay(tabId) {
    const problem = PROBLEMS[await getProblemIndex()];
    try {
        await chrome.scripting.executeScript({
            target: { tabId },
            func: buildOverlay,
            args: [problem.question]
        });
    } catch (err) {
        console.log("Could not inject overlay:", err.message);
    }
}



async function triggerLockout(tab) {
    await setLocked(true);
    await setProblemIndex(Math.floor(Math.random() * PROBLEMS.length));
    console.log("Lockout triggered!");
    if (tab) await showOverlay(tab.id);
}

