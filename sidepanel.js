let logs = [];
let currentTabId = null;

const btnToggle = document.getElementById("btn-toggle");
const btnClear = document.getElementById("btn-clear");
const btnExport = document.getElementById("btn-export");
const logList = document.getElementById("log-list");
const searchInput = document.getElementById("search-input");
const typeFilter = document.getElementById("type-filter");

// Dapatkan tab aktif saat side panel dibuka
async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    currentTabId = tab.id;
    chrome.runtime.sendMessage({ action: "GET_STATUS", tabId: currentTabId }, (res) => {
      updateToggleButton(res && res.attached);
    });
  }
}

function updateToggleButton(isAttached) {
  if (isAttached) {
    btnToggle.textContent = "Hentikan Pantauan";
    btnToggle.classList.add("active");
  } else {
    btnToggle.textContent = "Mulai Pantau Tab Ini";
    btnToggle.classList.remove("active");
  }
}

// Tombol Mulai / Hentikan Debugger
btnToggle.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  currentTabId = tab.id;

  chrome.runtime.sendMessage({ action: "TOGGLE_DEBUGGER", tabId: currentTabId }, (res) => {
    if (res && res.success) {
      updateToggleButton(res.attached);
    } else {
      console.error("Gagal mengubah status debugger:", res?.error);
    }
  });
});

// Bersihkan daftar log
btnClear.addEventListener("click", () => {
  logs = [];
  renderLogs();
});

// Ekspor hasil analisa ke file JSON
btnExport.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(logs, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `network-analysis-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

// Terima log baru dari background.js
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "NEW_NETWORK_LOG") {
    logs.unshift(message.data); // Tambahkan di urutan paling atas
    renderLogs();
  }
  if (message.action === "DEBUGGER_DETACHED" && message.tabId === currentTabId) {
    updateToggleButton(false);
  }
});

// Filter pencarian
searchInput.addEventListener("input", renderLogs);
typeFilter.addEventListener("change", renderLogs);

function renderLogs() {
  const keyword = searchInput.value.toLowerCase();
  const selectedType = typeFilter.value;

  const filtered = logs.filter((item) => {
    const matchKeyword = item.url.toLowerCase().includes(keyword) || 
                         (item.responseBody && item.responseBody.toLowerCase().includes(keyword));
    if (!matchKeyword) return false;

    if (selectedType === "API") return item.type === "XHR" || item.type === "Fetch";
    if (selectedType === "Document") return item.type === "Document";
    if (selectedType === "Script") return item.type === "Script";
    return true;
  });

  logList.innerHTML = "";
  filtered.forEach((item) => {
    const div = document.createElement("div");
    div.className = "log-item";
    div.innerHTML = `
      <div class="log-header">
        <div>
          <span class="badge ${item.method}">${item.method}</span>
          <span style="margin-left:6px; font-weight:bold;">${item.status}</span>
          <span style="margin-left:6px; color:var(--muted); font-size:11px;">[${item.type}]</span>
        </div>
        <span style="color:var(--muted); font-size:11px;">${item.timestamp}</span>
      </div>
      <div class="url">${item.url}</div>
    `;
    div.addEventListener("click", () => showDetail(item));
    logList.appendChild(div);
  });
}

// Tampilkan Modal Detail
function showDetail(item) {
  document.getElementById("detail-url").textContent = `${item.method}${item.url}\nStatus: ${item.status} \vert{} MIME:${item.mimeType}`;
  document.getElementById("detail-payload").textContent = item.postData || "(Tidak ada payload / GET request)";
  
  // Rapikan format JSON jika response berupa JSON
  let formattedBody = item.responseBody || "(Kosong)";
  try {
    const parsed = JSON.parse(formattedBody);
    formattedBody = JSON.stringify(parsed, null, 2);
  } catch (e) {}

  document.getElementById("detail-body").textContent = formattedBody;
  document.getElementById("detail-modal").classList.add("open");
}

document.getElementById("btn-close-modal").addEventListener("click", () => {
  document.getElementById("detail-modal").classList.remove("open");
});

init();
