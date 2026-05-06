let currentState = null;
let selectedChannelId = "base";

const introButton = document.getElementById("introButton");
const introModal = document.getElementById("introModal");
const closeIntroButton = document.getElementById("closeIntroButton");
const channelListElement = document.getElementById("channelList");
const selectedChannelNameElement = document.getElementById("selectedChannelName");
const selectedChannelMetaElement = document.getElementById("selectedChannelMeta");
const distinctLogsElement = document.getElementById("distinctLogs");
const serialLogsElement = document.getElementById("serialLogs");
const blockedLogsElement = document.getElementById("blockedLogs");

const addChannelButton = document.getElementById("addChannelButton");
const addSerialLogButton = document.getElementById("addSerialLogButton");

addChannelButton.addEventListener("click", async () => {
  const name = prompt("Channel name:");

  if (name === null || name.trim().length === 0) {
    return;
  }

  await postJson("/channels", {
    name,
  });

  await refreshState();
});

addSerialLogButton.addEventListener("click", async () => {
  const selectedChannel = getSelectedChannel();

  if (selectedChannel === null) {
    return;
  }

  const logTag = prompt("SerialLog LogTag:");

  if (logTag === null || logTag.trim().length === 0) {
    return;
  }

  await postJson("/serial-logs", {
    channelId: selectedChannel.id,
    logTag,
  });

  await refreshState();
});

introButton.addEventListener("click", () => {
  introModal.classList.remove("hidden");
});

closeIntroButton.addEventListener("click", () => {
  
  introModal.classList.add("hidden");
});

introModal.addEventListener("click", (event) => {
  if (event.target === introModal) {
    introModal.classList.add("hidden");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    introModal.classList.add("hidden");
  }
});

async function refreshState() {
  try {
    const response = await fetch("/state");
    currentState = await response.json();

    if (!currentState.channels.some((channel) => channel.id === selectedChannelId)) {
      selectedChannelId = currentState.selectedChannelId || "base";
    }

    render();
  } catch (error) {
    console.error("Could not refresh state:", error);
  }
}

function render() {

  
  
  renderChannels();

  const selectedChannel = getSelectedChannel();

  if (selectedChannel === null) {
    selectedChannelNameElement.textContent = "No Channel Selected";
    selectedChannelMetaElement.textContent = "";
    distinctLogsElement.innerHTML = "";
    serialLogsElement.innerHTML = "";
    blockedLogsElement.innerHTML = "";
    return;
  }

  selectedChannelNameElement.textContent = selectedChannel.name;
  selectedChannelMetaElement.textContent =
    `${selectedChannel.distinctLogs.length} distinct log(s), ` +
    `${selectedChannel.serialLogs.length} serial log(s)`;

  renderDistinctLogs(selectedChannel);
  renderSerialLogs(selectedChannel);
  renderBlockedLogs(selectedChannel);
}

function renderChannels() {
  channelListElement.innerHTML = "";

  for (const channel of currentState.channels) {
    const item = document.createElement("div");
    item.className = "channel-item";

    if (channel.id === selectedChannelId) {
      item.classList.add("active");
    }

    const name = document.createElement("span");
    name.className = "channel-name";
    name.textContent = channel.name;

    item.addEventListener("click", () => {
      selectedChannelId = channel.id;
      render();
    });

    item.appendChild(name);

    if (channel.id !== "base") {
      const deleteButton = document.createElement("button");
      deleteButton.className = "danger-button";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", async (event) => {
        event.stopPropagation();

        await deleteJson("/channels", {
          channelId: channel.id,
        });

        selectedChannelId = "base";
        await refreshState();
      });

      item.appendChild(deleteButton);
    }

    channelListElement.appendChild(item);
  }
}

function renderDistinctLogs(channel) {
  distinctLogsElement.innerHTML = "";

  if (channel.distinctLogs.length === 0) {
    distinctLogsElement.innerHTML =
      `<div class="empty-message">No distinct logs.</div>`;
    return;
  }

  for (const logEntry of channel.distinctLogs) {
    const card = document.createElement("div");
    card.className = "log-card";

    const header = document.createElement("div");
    header.className = "log-card-header";

    const title = document.createElement("div");
    title.innerHTML =
      `<div class="log-title">${escapeHtml(logEntry.message.LogTag)}</div>` +
      `<div class="log-time">${formatTime(logEntry.receivedAt)}</div>`;

    const deleteButton = document.createElement("button");
    deleteButton.className = "danger-button";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", async () => {
      await deleteJson("/distinct-log", {
        channelId: channel.id,
        logEntryId: logEntry.id,
      });

      await refreshState();
    });

    header.appendChild(title);
    header.appendChild(deleteButton);

    const pre = document.createElement("pre");
    pre.textContent = JSON.stringify(logEntry.message, null, 2);

    card.appendChild(header);
    card.appendChild(pre);

    distinctLogsElement.appendChild(card);
  }
}

function renderSerialLogs(channel) {
  serialLogsElement.innerHTML = "";

  if (channel.serialLogs.length === 0) {
    serialLogsElement.innerHTML =
      `<div class="empty-message">No serial logs.</div>`;
    return;
  }

  for (const logEntry of channel.serialLogs) {
    const card = document.createElement("div");
    card.className = "log-card";

    const header = document.createElement("div");
    header.className = "log-card-header";

    const title = document.createElement("div");
    title.innerHTML =
      `<div class="log-title">${escapeHtml(logEntry.logTag)}</div>` +
      `<div class="log-time">Last updated: ${formatTime(logEntry.lastUpdatedAt)}</div>`;

    const blockButton = document.createElement("button");
    blockButton.className = "danger-button";
    blockButton.textContent = "Block";

    blockButton.addEventListener("click", async () => {
      await postJson("/block-serial-log", {
        channelId: channel.id,
        logTag: logEntry.logTag,
      });

      await refreshState();
    });

    header.appendChild(title);
    header.appendChild(blockButton);

    const pre = document.createElement("pre");
    pre.textContent = JSON.stringify(logEntry.message, null, 2);

    card.appendChild(header);
    card.appendChild(pre);

    serialLogsElement.appendChild(card);
  }
}

function getSelectedChannel() {
  if (currentState === null) {
    return null;
  }

  return (
    currentState.channels.find((channel) => channel.id === selectedChannelId) ??
    null
  );
}

async function postJson(url, body) {
  await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

async function deleteJson(url, body) {
  await fetch(url, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

function formatTime(value) {
  const date = new Date(value);
  return date.toLocaleTimeString();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderBlockedLogs(channel) {
  blockedLogsElement.innerHTML = "";

  if (channel.blockedSerialLogTags.length === 0) {
    blockedLogsElement.innerHTML =
      `<div class="empty-message">No blocked logs.</div>`;
    return;
  }

  for (const logTag of channel.blockedSerialLogTags) {
    const card = document.createElement("div");
    card.className = "blocked-log-card";

    const title = document.createElement("div");
    title.className = "blocked-log-title";
    title.textContent = logTag;

    const description = document.createElement("div");
    description.className = "log-time";
    description.textContent = "Blocked SerialLog signature";

    card.appendChild(title);
    card.appendChild(description);

    blockedLogsElement.appendChild(card);
  }
}

refreshState();
setInterval(refreshState, 500);