// Installation, display controls and offline status stay independent of the
// stroke renderer. A local file or a browser without workers still runs lessons.
(() => {
  const panel = byId("app-panel");
  const install = byId("install");
  const confirm = byId("confirm-install");
  const full = byId("fullscreen");
  const offline = byId("offline");
  const check = byId("check-update");
  const updateText = byId("update-detail");
  const workerUrl = new URL("./sw.js", document.baseURI).href;
  const resumeKey = "bishun:resume:" + new URL("./", document.baseURI).pathname;
  const isWeb = /^https?:$/.test(location.protocol);
  const workers = isWeb && isSecureContext && "serviceWorker" in navigator ? navigator.serviceWorker : null;
  let installed = navigator.standalone || matchMedia("(display-mode: standalone), (display-mode: minimal-ui), (display-mode: fullscreen)").matches;
  let promptEvent, toastTimer;

  function notify(message) {
    const notice = byId("app-message");
    notice.textContent = message;
    notice.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { notice.hidden = true; }, 3400);
  }

  function guide() {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
      return "在 Safari 中轻点“共享”，选择“添加到主屏幕”。如果看到“作为网页 App 打开”，请打开它，再轻点“添加”。";
    }
    if (/Android/.test(ua)) return "在浏览器菜单中选择“安装应用”或“添加到主屏幕”，再按提示确认。";
    if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium/.test(ua)) {
      return "在 Safari 的“文件”菜单中选择“添加到程序坞”，再点“添加”。";
    }
    return "在电脑上用 Chrome 或 Edge 打开此页，点击地址栏的安装图标，也可在浏览器菜单中选择将网页安装为应用。";
  }

  function installUI() {
    install.hidden = !isWeb || !!installed;
    byId("install-guide").hidden = !!installed;
    byId("panel-title").textContent = installed ? "离线与更新" : "安装应用";
    confirm.hidden = !promptEvent;
    byId("install-help").textContent = promptEvent
      ? "安装后，从桌面就能打开汉字笔顺。" : guide();
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    promptEvent = event;
    installUI();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    promptEvent = null;
    installUI();
    if (panel.open) panel.close();
    notify("汉字笔顺已安装");
  });
  confirm.addEventListener("click", async () => {
    const event = promptEvent;
    if (!event) return;
    promptEvent = null;
    confirm.hidden = true;
    try {
      await event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === "accepted" && panel.open) panel.close();
    } catch {
      // Browsers can withdraw eligibility while the dialog is open.
    } finally {
      installUI();
    }
  });
  function openPanel() {
    player.pause();
    installUI();
    panel.showModal();
  }
  install.addEventListener("click", openPanel);
  offline.addEventListener("click", openPanel);
  byId("close-app-panel").addEventListener("click", () => panel.close());
  panel.addEventListener("click", event => {
    if (event.target !== panel) return;
    const b = panel.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) {
      panel.close();
    }
  });
  installUI();

  const root = document.documentElement;
  const enter = root.requestFullscreen || root.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  const inFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  let focusLayout = false;
  function displayUI() {
    const on = inFullscreen() || focusLayout;
    const supported = enter && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);
    const text = focusLayout || !supported ? (on ? "退出专注" : "专注模式") : (on ? "退出全屏" : "全屏");
    root.classList.toggle("immersive", on);
    full.setAttribute("aria-pressed", String(on));
    full.setAttribute("aria-label", text);
    full.title = text;
    full.querySelector("span").textContent = text;
    full.querySelector("use").setAttribute("href", on ? "#shrink" : "#expand");
    full.hidden = false;
  }
  full.addEventListener("click", async () => {
    try {
      if (inFullscreen()) await exit.call(document);
      else if (focusLayout) focusLayout = false;
      else if (enter && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true)) {
        await enter.call(root, { navigationUI: "hide" });
      } else focusLayout = true;
    } catch {
      if (!inFullscreen()) {
        focusLayout = true;
        notify("浏览器未允许全屏，已切换到专注模式");
      }
    }
    displayUI();
  });
  document.addEventListener("fullscreenchange", displayUI);
  document.addEventListener("webkitfullscreenchange", displayUI);
  document.addEventListener("keydown", event => {
    if (focusLayout && event.key === "Escape" && !document.querySelector("dialog[open]")) {
      focusLayout = false;
      displayUI();
    }
  });
  displayUI();

  if (!workers) {
    byId("cache-detail").textContent = "当前环境无法保存离线资料。请通过 HTTPS 在支持离线学习的浏览器中打开。";
    check.hidden = true;
    return;
  }

  // Some browser download managers bypass workers entirely for <a download>.
  // Read the same-origin file through fetch first, then save it from memory.
  const book = byId("download");
  book.addEventListener("click", async event => {
    if (!controller() || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (book.hasAttribute("aria-busy")) return;
    book.setAttribute("aria-busy", "true");
    byId("book-error").hidden = true;
    try {
      const response = await fetch(book.href);
      if (!response.ok) throw new Error("Workbook unavailable");
      const file = await response.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = book.download;
      link.hidden = true;
      book.after(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch {
      byId("book-error").hidden = false;
    } finally {
      book.removeAttribute("aria-busy");
    }
  });

  let registration, checking = false, complete = false, failed = false;
  let lastCheck = 0, pending = false, reloading = false;
  const controller = () => workers.controller?.scriptURL === workerUrl ? workers.controller : null;
  let previous = controller();

  function status() {
    const online = navigator.onLine;
    const state = complete ? (online ? "ready" : "offline") : failed || !online ? "failed" : "saving";
    const labels = {
      ready: ["cloud", "可离线学习", "课程、偏旁字库和 24 页练习册均已保存，断网也能使用。"],
      offline: ["disconnected", "正在离线学习", "笔顺、偏旁和字帖仍可使用。联网后会自动检查更新。"],
      saving: ["sync", "正在准备离线资料", "首次需要下载约 4 MB，请保持联网，直到显示“可离线学习”。"],
      failed: ["disconnected", "离线资料未就绪", "请检查网络和设备可用空间，联网后重新下载。"],
    };
    const [icon, label, message] = labels[state];
    offline.hidden = false;
    offline.dataset.state = state;
    offline.querySelector("use").setAttribute("href", "#" + icon);
    offline.querySelector("span").textContent = label;
    byId("cache-title").textContent = label;
    byId("cache-detail").textContent = message;
    check.disabled = !pending && (checking || !online || state === "saving");
    check.textContent = pending ? "立即更新" : !complete && failed ? "重新下载" : "检查更新";
    if (pending) updateText.textContent = "新版已就绪，空闲时自动更新。";
    else if (!online) updateText.textContent = "等待联网";
    else if (!complete) updateText.textContent = "";
    else if (!updateText.textContent || updateText.textContent === "等待联网") updateText.textContent = "联网时自动更新";
  }

  function askWorker(worker, type) {
    return new Promise((resolve, reject) => {
      const { port1, port2 } = new MessageChannel();
      const timer = setTimeout(() => { port1.close(); reject(new Error("Cache check timed out")); }, type === "STATUS" ? 8000 : 120000);
      port1.onmessage = ({ data }) => {
        clearTimeout(timer);
        port1.close();
        resolve(data.complete);
      };
      worker.postMessage({ type }, [port2]);
    });
  }

  async function verifyCache(repair = false) {
    const worker = controller();
    if (!worker) return;
    try {
      const ok = await askWorker(worker, repair ? "REPAIR" : "STATUS");
      if (worker !== controller()) return;
      complete = ok;
      failed = !ok;
    } catch {
      if (worker !== controller()) return;
      failed = true;
      complete = false;
    }
    status();
  }

  // Never reload over a running stroke, a search, a fullscreen presentation
  // or a print preview. Navigation stays in the URL; other state is tab-local.
  function applyUpdate() {
    if (reloading || !pending) return;
    reloading = true;
    try {
      sessionStorage.setItem(resumeKey, JSON.stringify({
        url: location.href, speed: byId("speed").value, y: window.scrollY,
        partOnly, index: player.index, mode: player.mode, range: player.range,
      }));
    } catch { /* The selected letter still survives in the URL. */ }
    location.reload();
  }

  let reloadTimer;
  function whenIdle() {
    if (!pending || reloading) return;
    clearTimeout(reloadTimer);
    if (document.hidden || document.querySelector("dialog[open]") ||
        root.classList.contains("immersive") || matchMedia("print").matches ||
        !byId("loading").hidden || ["playing", "paused"].includes(player.mode)) {
      reloadTimer = setTimeout(whenIdle, 1600);
      return;
    }
    applyUpdate();
  }

  initialView.then(() => {
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(resumeKey));
      sessionStorage.removeItem(resumeKey);
    } catch { return; }
    if (saved?.url !== location.href || !selected) return;
    if (saved.partOnly && selected.marked && !partOnly) byId("focus-switch").click();
    if ([...byId("speed").options].some(option => option.value === saved.speed)) {
      byId("speed").value = saved.speed;
      player.speed = Number(saved.speed);
    }
    if (saved.mode === "section") {
      const phase = selected.phases?.find(p => p.start === saved.range?.start && p.end === saved.range?.end);
      if (phase) player.studyRange(phase, false);
    } else if (["step", "paused"].includes(saved.mode) && Number.isInteger(saved.index)) {
      player.jump(saved.index);
    }
    window.scrollTo(0, saved.y || 0);
    notify("已自动更新，继续学习");
  });

  workers.addEventListener("controllerchange", async () => {
    const next = controller();
    const updated = previous && next && previous !== next;
    previous = next;
    if (!next) return;
    await verifyCache();
    if (updated && complete) {
      pending = true;
      status();
      reloadTimer = setTimeout(whenIdle, 1800);
    }
  });

  function watch(worker) {
    if (!worker) return;
    if (complete) updateText.textContent = "正在下载新版…";
    worker.addEventListener("statechange", () => {
      if (worker.state === "redundant" && worker !== controller()) {
        failed = !complete;
        if (complete) updateText.textContent = "新版未下载完成，稍后自动重试。";
        status();
      }
    });
  }

  async function refresh(manual = false) {
    if (checking || pending) return;
    checking = true;
    lastCheck = Date.now();
    if (manual) updateText.textContent = "正在检查更新…";
    status();
    try {
      if (!registration || (!registration.active && !registration.installing && !registration.waiting)) {
        registration = await workers.register(workerUrl, { scope: "./", updateViaCache: "none" });
        registration.addEventListener("updatefound", () => watch(registration.installing));
        watch(registration.installing);
      }
      if (controller()) await verifyCache(navigator.onLine);
      if (navigator.onLine && registration.active && !registration.installing && !registration.waiting) {
        await registration.update();
        if (manual && !registration.installing && !pending) updateText.textContent = "已是最新版本";
      }
    } catch {
      if (!complete) failed = true;
      if (complete) updateText.textContent = "暂时无法更新，仍可使用当前版本。";
    } finally {
      checking = false;
      status();
    }
  }

  check.addEventListener("click", () => pending ? applyUpdate() : refresh(true));
  window.addEventListener("online", () => { status(); refresh(); });
  window.addEventListener("offline", status);
  function onReturn() {
    if (document.hidden) return;
    if (pending) whenIdle();
    else if (!complete || Date.now() - lastCheck > 15 * 60 * 1000) refresh();
  }
  document.addEventListener("visibilitychange", onReturn);
  window.addEventListener("pageshow", event => { if (event.persisted) onReturn(); });
  setInterval(() => { if (!document.hidden && navigator.onLine) refresh(); }, 60 * 60 * 1000);
  refresh();
})();
