// Menyimpan daftar tabId yang sedang aktif dipantau
const attachedTabs = new Set();

// Menyimpan metadata sementara untuk mencocokkan request dan response
const pendingRequests = new Map();

// Membuka Side Panel saat ikon ekstensi di toolbar diklik
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error("SidePanel Error:", error));

// Mendengarkan perintah dari antarmuka Side Panel
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "TOGGLE_DEBUGGER") {
    handleToggleDebugger(message.tabId)
      .then((status) => sendResponse({ success: true, attached: status }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true; // Menandakan respons asynchronous
  }

  if (message.action === "GET_STATUS") {
    sendResponse({ attached: attachedTabs.has(message.tabId) });
    return false;
  }
});

// Fungsi untuk menghubungkan atau melepaskan chrome.debugger
async function handleToggleDebugger(tabId) {
  if (!tabId) throw new Error("Tab ID tidak valid.");

  if (attachedTabs.has(tabId)) {
    await chrome.debugger.detach({ tabId });
    attachedTabs.delete(tabId);
    return false;
  } else {
    // Hubungkan menggunakan Chrome DevTools Protocol versi 1.3
    await chrome.debugger.attach({ tabId }, "1.3");
    attachedTabs.add(tabId);

    // Aktifkan domain Network untuk memantau lalu lintas data
    await chrome.debugger.sendCommand({ tabId }, "Network.enable");
    return true;
  }
}

// Mendengarkan seluruh event dari Chrome DevTools Protocol
chrome.debugger.onEvent.addListener(async (source, method, params) => {
  const tabId = source.tabId;
  if (!attachedTabs.has(tabId)) return;

  // 1. Saat request dikirim (menangkap URL, Method, Headers, dan POST Payload)
  if (method === "Network.requestWillBeSent") {
    pendingRequests.set(params.requestId, {
      requestId: params.requestId,
      tabId: tabId,
      timestamp: new Date().toLocaleTimeString(),
      url: params.request.url,
      method: params.request.method,
      type: params.type || "Other",
      requestHeaders: params.request.headers,
      postData: params.request.postData || null,
      status: "Pending",
      mimeType: "",
      responseBody: null
    });
  }

  // 2. Saat header response diterima dari server
  if (method === "Network.responseReceived") {
    const req = pendingRequests.get(params.requestId);
    if (req) {
      req.status = params.response.status;
      req.mimeType = params.response.mimeType;
      req.responseHeaders = params.response.headers;
    }
  }

  // 3. Saat seluruh body selesai diunduh
  if (method === "Network.loadingFinished") {
    const req = pendingRequests.get(params.requestId);
    if (!req) return;

    // Filter hanya tipe teks/JSON/HTML/Script agar memori tetap ringan
    const isReadable =
      req.mimeType.includes("json") ||
      req.mimeType.includes("text") ||
      req.mimeType.includes("javascript") ||
      req.mimeType.includes("xml") ||
      req.type === "XHR" ||
      req.type === "Fetch";

    if (isReadable) {
      try {
        const res = await chrome.debugger.sendCommand(
          { tabId },
          "Network.getResponseBody",
          { requestId: params.requestId }
        );

        req.responseBody = res.base64Encoded
          ? "[Base64 Encoded Data]"
          : res.body;
      } catch (err) {
        req.responseBody = `[Tidak tersedia: ${err.message}]`;
      }
    } else {
      req.responseBody = `[Binary / Media File: ${req.mimeType}]`;
    }

    // Kirim data lengkap ke Side Panel untuk ditampilkan
    chrome.runtime.sendMessage({
      action: "NEW_NETWORK_LOG",
      data: req
    }).catch(() => {
      // Abaikan error jika side panel sedang tertutup
    });

    pendingRequests.delete(params.requestId);
  }
});

// Bersihkan state jika debugger terputus (misal: user klik Cancel pada banner)
chrome.debugger.onDetach.addListener((source, reason) => {
  attachedTabs.delete(source.tabId);
  chrome.runtime.sendMessage({
    action: "DEBUGGER_DETACHED",
    tabId: source.tabId,
    reason: reason
  }).catch(() => {});
});
