console.log("ProdActivity worker service started!");


const PRODUCTIVE_SITES = [
    "https://www.google.com/",
    "https://boilerexams.com",
    "https://purdue.brightspace.com"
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
  console.log(tab?.url, isProductive(tab?.url) ? "productive" : "unproductive");
}

chrome.tabs.onActivated.addListener(checkActiveTab);
chrome.tabs.onUpdated.addListener((id, info) => {
  if (info.status === "complete") checkActiveTab();
});