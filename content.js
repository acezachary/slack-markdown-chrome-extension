(function () {

  function getThreadPanel() {
    const header = document.querySelector('[data-qa="flexpane-title-container"]');
    if (!header) return null;
    return header.closest('.p-flexpane') || header.parentElement;
  }

  function getChannelName() {
    const channel = document.querySelector('[data-qa="channel_name"]');
    return channel ? channel.innerText : "Unknown Channel";
  }

  function extractFormattedText(container) {
    let result = "";

    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        result += node.textContent;
        return;
      }

      if (node.nodeType !== Node.ELEMENT_NODE) return;

      const tag = node.tagName.toLowerCase();

      if (tag === "br") {
        result += "\n";
        return;
      }

      if (tag === "pre") {
        result += "\n```\n" + node.innerText.trim() + "\n```\n";
        return;
      }

      if (tag === "code" && node.parentElement.tagName.toLowerCase() !== "pre") {
        result += "`" + node.innerText + "`";
        return;
      }

      if (tag === "li") {
        const parentTag = node.parentElement ? node.parentElement.tagName.toLowerCase() : "ul";
        if (parentTag === "ol") {
          const siblings = [...node.parentElement.children].filter(c => c.tagName.toLowerCase() === "li");
          const index = siblings.indexOf(node) + 1;
          result += `${index}. `;
        } else {
          result += "- ";
        }
        node.childNodes.forEach(walk);
        result += "\n";
        return;
      }

      if (tag === "a") {
        const href = node.getAttribute("href") || "";
        const linkText = node.innerText.trim();
        if (href && linkText) {
          result += `[${linkText}](${href})`;
        } else {
          result += linkText;
        }
        return;
      }

      if (tag === "blockquote") {
        result += "> ";
        node.childNodes.forEach(walk);
        result += "\n";
        return;
      }

      if (tag === "div" || tag === "p") {
        node.childNodes.forEach(walk);
        result += "\n";
        return;
      }

      node.childNodes.forEach(walk);
    }

    walk(container);
    return result.trim();
  }

  function extractMessages() {
    const messages = [];
    const panel = getThreadPanel();
    if (!panel) return messages;

    const messageBlocks = panel.querySelectorAll('[data-qa="message_container"]');
    let lastUser = "";
    let lastTime = "";

    messageBlocks.forEach(block => {
      const userEl = block.querySelector('[data-qa="message_sender_name"]');
      const timeEl = block.querySelector("a[data-qa='message_timestamp']");
      const textEl = block.querySelector('[data-qa="message-text"]');

      if (!textEl) return;
      if (userEl) lastUser = userEl.innerText.trim();
      if (timeEl) lastTime = timeEl.innerText.trim();
      if (!lastUser) return;

      messages.push({
        user: lastUser,
        time: lastTime,
        text: extractFormattedText(textEl)
      });
    });

    return messages;
  }

  function formatMarkdown(channel, messages) {
    let md = `# Slack Thread Export\n\n`;
    md += `Channel: ${channel}\n`;
    md += `Exported At: ${new Date().toLocaleString()}\n\n`;
    md += `---\n\n`;
    md += `## Messages\n\n`;

    messages.forEach(msg => {
      md += `### ${msg.user} - ${msg.time}\n`;
      md += `${msg.text}\n\n`;
    });

    md += `---\n\n`;
    md += `My objective for replying:\n[Fill in]\n\n`;
    md += `Tone preference:\n[Concise / Direct / Diplomatic / Firm]\n\n`;

    return md;
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type !== "extractThread") return;

    const messages = extractMessages();
    if (!messages.length) {
      sendResponse({ error: "No thread panel detected. Open a thread first." });
      return;
    }

    const channel = getChannelName();
    const markdown = formatMarkdown(channel, messages);
    sendResponse({ markdown });
  });

})();
