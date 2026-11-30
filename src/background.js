// the bread and butter of the extension... basically every background task is handled here 

console.log("ProdActivity worker service started!");
importScripts("problems.js");

const PRODUCTIVE_SITES = [ //hardcoded list of productive sites, will add customization later
    "www.google.com",
    "boilerexams.com",
    "purdue.brightspace.com",
    "edstem.org",
    "github.com"
];

const BALANCE_KEY = "rewardSeconds"; // all "_KEY" constants link to chrome.storage.local to store data
const LAST_KEY = "lastCheckpoint";
const STATE_KEY = "lastState";
const LOCKED_KEY = "locked";
const WRONG_KEY = "wrongCount";

const ALARM_NAME = "tick";
const LOCKOUT_ALARM = "lockout";
const TICK_SECONDS = 30;
const BALANCE = 1800; // 30 minutes (in seconds for easier math)
const MAX_ELAPSED = 90;

const REWARD_SECONDS = 300;
const WRONG_ANSWER_PENALTY = 60;
const MIN_REWARD_SECONDS = 30;

function isProductive(url) { // checks if URL is productive by comparing against productive list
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

async function checkActiveTab() { // checks active tab and returns it, also logs if productive or unproductive
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab) return null;
    console.log(tab?.url, isProductive(tab?.url) ? "productive" : "unproductive");
    return tab;
}

function stateOf(tab) {
    if (!tab) return "idle";
    return isProductive(tab.url) ? "productive" : "unproductive";
}

function rateFor(state) {
    return state === "productive" ? 1 : state === "unproductive" ? -1 : 0;
}

async function setLocked(value) { // all "set" functions change the value of a key in chrome.storage.local
    await chrome.storage.local.set({ [LOCKED_KEY]: value });
}

async function isLocked() {
    const data = await chrome.storage.local.get({ [LOCKED_KEY]: false });
    return data[LOCKED_KEY];
}

async function getBalance() { // all "get" functions retrieve the value of a key in chrome.storage.local
    const data = await chrome.storage.local.get({ [BALANCE_KEY]: BALANCE });
    return data[BALANCE_KEY];
}

async function setBalance(value) {
    await chrome.storage.local.set({ [BALANCE_KEY]: value });
}

async function setProblemIndex(index) {
    await chrome.storage.local.set({ problemIndex: index });
}

async function getProblemIndex() {
    const data = await chrome.storage.local.get({ problemIndex: 0 });
    return data.problemIndex;
}

async function getWrongCount() {
    const data = await chrome.storage.local.get({ [WRONG_KEY]: 0 });
    return data[WRONG_KEY];
}

async function setWrongCount(value) {
    await chrome.storage.local.set({ [WRONG_KEY]: value });
}

async function settle(newState) {
    const data = await chrome.storage.local.get({
        [BALANCE_KEY]: BALANCE,
        [LAST_KEY]: Date.now(),
        [STATE_KEY]: "idle"
    });
    const now = Date.now();
    const elapsed = Math.min((now - data[LAST_KEY]) / 1000, MAX_ELAPSED);
    const balance = Math.max(0, data[BALANCE_KEY] + rateFor(data[STATE_KEY]) * elapsed);
    await chrome.storage.local.set({
        [BALANCE_KEY]: balance,
        [LAST_KEY]: now,
        [STATE_KEY]: newState
    });
    return balance;
}

async function chromeIsFocused() { // checks if chrome is tabbed in and focused, returns true if so, false otherwise
    const popups = await chrome.runtime.getContexts({ contextTypes: ["POPUP"] });
    if (popups.length > 0) return true;

    try {
        const window = await chrome.windows.getLastFocused();
        return window.focused;
    } catch {
        return false;
    }
}

async function doRefresh() { // main refresh function, checks if locked, checks active tab, settles balance, and triggers lockout if necessary
    if (await isLocked()) {
        await settle("idle");
        await chrome.alarms.clear(LOCKOUT_ALARM);
        const lockedTab = await checkActiveTab();
        if (lockedTab) await showOverlay(lockedTab.id);
        return;
    }
    const tab = await checkActiveTab();
    const state = (await chromeIsFocused()) ? stateOf(tab) : "unproductive";
    const balance = await settle(state);
    console.log(`Balance: ${Math.round(balance)}s (${state})`);
    if (balance < 1) {
        await triggerLockout(tab);
        return;
    }
    if (state === "unproductive") {
        chrome.alarms.create(LOCKOUT_ALARM, { when: Date.now() + balance * 1000 + 250 });
    } else {
        await chrome.alarms.clear(LOCKOUT_ALARM);
    }
}

let refreshQueue = Promise.resolve();
function refresh() {
    refreshQueue = refreshQueue.then(doRefresh).catch((err) => console.log("refresh error:", err));
    return refreshQueue;
}

async function ensureAlarm() { // ensures alarm exists; alarm is based off of how many minutes are in the tick frame; alarm is a way to create a timer
    const existing = await chrome.alarms.get(ALARM_NAME);
    if (!existing) {
        chrome.alarms.create(ALARM_NAME, { periodInMinutes: TICK_SECONDS / 60 });
    }
}

function buildOverlay(questionText, choices) { // builds the question overlay
    if (document.getElementById("prod-activity-overlay")) return;

    function renderMath(text, parent) {
        text.split(/(\$[^$]+\$)/g).forEach((part) => {
            if (part.length > 2 && part.startsWith("$") && part.endsWith("$")) {
                const span = document.createElement("span");
                try {
                    katex.render(part.slice(1, -1), span, { throwOnError: false });
                } catch (e) {
                    span.textContent = part;
                }
                parent.appendChild(span);
            } else {
                parent.appendChild(document.createTextNode(part));
            }
        });
    }

    const overlay = document.createElement("div");
    overlay.id = "prod-activity-overlay";
    overlay.style.cssText =
        "position:fixed;inset:0;z-index:2147483647;background:#111;color:#fff;" +
        "display:flex;flex-direction:column;align-items:center;justify-content:center;" +
        "font-family:sans-serif;padding:24px;";

    const heading = document.createElement("h1");
    heading.textContent = "Out of time, answer this question to continue!";

    const question = document.createElement("div");
    question.style.cssText =
        "font-size:20px;line-height:1.6;max-width:700px;width:100%;margin:16px 0 8px;text-align:left;";
    renderMath(questionText, question);

    const choicesBox = document.createElement("div");
    choicesBox.style.cssText =
        "font-size:20px;max-width:700px;width:100%;margin:0 0 16px;text-align:left;";
    (choices || []).forEach((choice, i) => {
        const row = document.createElement("div");
        row.style.cssText = "margin:8px 0;";
        row.append(document.createTextNode(String.fromCharCode(65 + i) + ".  "));
        renderMath(choice, row);
        choicesBox.appendChild(row);
    });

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

    overlay.append(heading, question, choicesBox, input, button, message);
    document.documentElement.appendChild(overlay);
    input.focus();
}

async function injectKatex(tabId) { // injects KaTeX CSS and JS into the page for rendering math
    const cssText = await (await fetch(chrome.runtime.getURL("katex/katex.min.css"))).text();
    const css = cssText.replace(/url\(fonts\//g, "url(" + chrome.runtime.getURL("katex/fonts/"));
    await chrome.scripting.insertCSS({ target: { tabId }, css });
    await chrome.scripting.executeScript({ target: { tabId }, files: ["katex/katex.min.js"] });
}

async function showOverlay(tabId) { // displays question overlay on the page, injects KaTeX if necessary
    const problem = PROBLEMS[await getProblemIndex()];
    try {
        const [{ result: exists }] = await chrome.scripting.executeScript({
            target: { tabId },
            func: () => !!document.getElementById("prod-activity-overlay")
        });
        if (exists) return;

        await injectKatex(tabId);
        await chrome.scripting.executeScript({
            target: { tabId },
            func: buildOverlay,
            args: [problem.question, problem.choices]
        });
    } catch (err) {
        console.log("Could not inject overlay:", err.message);
    }
}

async function reinjectIfLocked(tabId) {
    if (await isLocked()) await showOverlay(tabId);
}

async function triggerLockout(tab) { // triggers lockout, sets balance to 0, sets locked to true, and shows overlay
    if (await isLocked()) return;
    await setLocked(true);
    await setBalance(0);
    await chrome.storage.local.set({ [STATE_KEY]: "idle", [LAST_KEY]: Date.now() });
    await setProblemIndex(Math.floor(Math.random() * PROBLEMS.length));
    console.log("Lockout triggered!");
    if (tab) await showOverlay(tab.id);
}

chrome.runtime.onInstalled.addListener(async () => {
    const data = await chrome.storage.local.get(BALANCE_KEY);
    if (data[BALANCE_KEY] === undefined) {
        await setBalance(BALANCE);
    }
    await ensureAlarm();
});

chrome.runtime.onStartup.addListener(ensureAlarm);

chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME || alarm.name === LOCKOUT_ALARM) refresh();
});

chrome.tabs.onActivated.addListener(async (info) => {
    await refresh();
    await reinjectIfLocked(info.tabId);
});

chrome.tabs.onUpdated.addListener(async (tabId, info) => {
    if (info.status === "complete") {
        await refresh();
        await reinjectIfLocked(tabId);
    }
});

chrome.windows.onFocusChanged.addListener(() => refresh());

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => { // handles user response for questions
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
            await chrome.storage.local.set({ [LAST_KEY]: Date.now(), [STATE_KEY]: "idle" });
            console.log(`Correct answer! Rewarded ${reward} seconds.`);
            sendResponse({ correct: true });
            await refresh();
        } else {
            await setWrongCount(wrongCount + 1);
            console.log(`Wrong answer. Wrong count: ${wrongCount + 1}`);
            sendResponse({ correct: false });
        }
    })();

    return true;
});
