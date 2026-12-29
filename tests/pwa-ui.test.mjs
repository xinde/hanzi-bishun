import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

const script = await readFile(new URL("../pwa.js", import.meta.url), "utf8");

// Small capability harness for launch modes that the local browser cannot
// enter. No installation, fullscreen transition or network access is needed.
function setup({ platform = "Linux", ua = "", installed = false, allow = true } = {}) {
  const elements = new Map();
  function byId(key) {
    if (elements.has(key)) return elements.get(key);
    const el = Object.assign(new EventTarget(), {
      hidden: false,
      open: false,
      attrs: {},
      styleNames: new Set(),
      showModal() { this.open = true; },
      close() { this.open = false; },
      click() { this.dispatchEvent(new Event("click")); },
      setAttribute(name, value) { this.attrs[name] = value; },
      querySelector(name) { return name === "dialog[open]" ? null : byId(key + " " + name); },
    });
    el.classList = { toggle(name, value) { value ? el.styleNames.add(name) : el.styleNames.delete(name); } };
    elements.set(key, el);
    return el;
  }
  const location = new URL("https://xinde.github.io/hanzi-bishun/");
  const window = new EventTarget();
  const root = byId("root");
  const document = Object.assign(byId("document"), {
    baseURI: location.href,
    documentElement: root,
    fullscreenEnabled: true,
    fullscreenElement: null,
    async exitFullscreen() {
      this.fullscreenElement = null;
      this.dispatchEvent(new Event("fullscreenchange"));
    },
  });
  root.requestFullscreen = async function (options) {
    assert.equal(this, root);
    assert.equal(options.navigationUI, "hide");
    if (!allow) throw new Error("fullscreen denied");
    document.fullscreenElement = this;
    document.dispatchEvent(new Event("fullscreenchange"));
  };
  runInNewContext(script, {
    URL, window, location, document, byId, isSecureContext: true,
    navigator: { userAgent: ua, platform, standalone: installed },
    player: { pause() {} },
    matchMedia: () => ({ matches: false }),
    setTimeout() {}, clearTimeout() {},
  });
  return { window, document, root, byId, toggle: byId("fullscreen") };
}

const flush = () => new Promise(resolve => setImmediate(resolve));

test("全屏调用标准 API，按钮和系统退出事件都能还原布局", async () => {
  const { document, root, toggle } = setup();
  toggle.click();
  await flush();
  assert.equal(document.fullscreenElement, root);
  assert.equal(toggle.attrs["aria-label"], "退出全屏");
  assert.ok(root.styleNames.has("immersive"));
  toggle.click();
  await flush();
  assert.equal(document.fullscreenElement, null);
  toggle.click();
  await flush();
  await document.exitFullscreen();
  assert.equal(toggle.attrs["aria-pressed"], "false");
  assert.ok(!root.styleNames.has("immersive"));
});

test("浏览器拒绝全屏时可以进入专注模式，再按 Esc 恢复", async () => {
  const { document, root, toggle } = setup({ allow: false });
  toggle.click();
  await flush();
  assert.equal(document.fullscreenElement, null);
  assert.equal(toggle.attrs["aria-label"], "退出专注");
  assert.ok(root.styleNames.has("immersive"));
  document.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));
  assert.ok(!root.styleNames.has("immersive"));
});

test("安装入口只在用户确认后调用浏览器安装提示，安装完成后隐藏", async () => {
  const { window, byId } = setup();
  let calls = 0;
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt() { calls++; },
    userChoice: Promise.resolve({ outcome: "accepted" }),
  });
  window.dispatchEvent(event);
  assert.ok(event.defaultPrevented);
  byId("install").click();
  assert.equal(calls, 0);
  assert.equal(byId("confirm-install").hidden, false);
  byId("confirm-install").click();
  await flush();
  assert.equal(calls, 1);
  assert.equal(byId("app-panel").open, false);
  window.dispatchEvent(new Event("appinstalled"));
  assert.equal(byId("install").hidden, true);
});

test("已安装的窗口不重复提示，Apple 设备显示对应安装步骤", () => {
  assert.equal(setup({ installed: true }).byId("install").hidden, true);
  assert.match(setup({ ua: "iPhone Safari" }).byId("install-help").textContent, /添加到主屏幕/);
  assert.match(setup({ ua: "Macintosh Safari" }).byId("install-help").textContent, /添加到程序坞/);
});
