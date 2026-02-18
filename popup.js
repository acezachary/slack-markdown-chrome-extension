const status = document.getElementById("status");
const output = document.getElementById("output");
const copyBtn = document.getElementById("copyBtn");

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  if (!tab || !tab.url || !tab.url.includes("app.slack.com")) {
    status.textContent = "Not on Slack. Navigate to app.slack.com first.";
    return;
  }

  chrome.tabs.sendMessage(tab.id, { type: "extractThread" }, (response) => {
    if (chrome.runtime.lastError) {
      status.textContent = "Could not reach the page. Try reloading Slack.";
      return;
    }

    if (response.error) {
      status.textContent = response.error;
      return;
    }

    status.textContent = "Thread extracted.";
    output.value = response.markdown;
    copyBtn.disabled = false;
  });
});

copyBtn.addEventListener("click", () => {
  navigator.clipboard.writeText(output.value).then(() => {
    copyBtn.textContent = "Copied!";
    setTimeout(() => { copyBtn.textContent = "Copy to Clipboard"; }, 1500);
  });
});
