import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { buildWorker } from "../scripts/sync-pwa.mjs";

const file = name => new URL("../" + name, import.meta.url);
const text = name => readFile(file(name), "utf8");
const worker = await text("sw.js");
const scope = "https://xinde.github.io/hanzi-bishun/";
const url = name => new URL(name, scope).href;
const cachePrefix = "hanzi-bishun:/hanzi-bishun/:";

test("安装清单限定在项目路径，图标规格与 PNG 内容一致", async () => {
  const meta = JSON.parse(await text("manifest.webmanifest"));
  const html = await text("index.html");
  assert.match(html, /rel="manifest" href="manifest.webmanifest"/);
  assert.equal(url(meta.scope), scope);
  assert.equal(url(meta.start_url), scope);
  assert.equal(new URL(meta.id, new URL(scope).origin).href, scope);
  assert.equal(meta.display, "standalone");
  assert.ok(meta.display_override.includes("fullscreen"));
  assert.ok(meta.shortcuts.every(item => url(item.url).startsWith(scope)));
  for (const size of [192, 512]) {
    assert.ok(meta.icons.find(icon => icon.purpose === "any" && icon.sizes === size + "x" + size));
  }
  assert.ok(meta.icons.some(icon => icon.purpose === "maskable"));
  const apple = html.match(/rel="apple-touch-icon" sizes="([^"]+)" href="([^"]+)"/);
  for (const icon of [...meta.icons, { sizes: apple[1], src: apple[2] }]) {
    const png = await readFile(file(icon.src));
    assert.equal(png.toString("ascii", 1, 4), "PNG");
    assert.equal(png.readUInt32BE(16) + "x" + png.readUInt32BE(20), icon.sizes);
  }
});

function simulate(reject = false) {
  const events = {};
  const actions = [];
  const previous = cachePrefix + "old";
  const unrelated = ["other-app", "hanzi-bishun:/other/:stable"];
  const contents = new Map([[previous, new Map()], ...unrelated.map(name => [name, new Map()])]);
  const caches = {
    async open(name) {
      if (!contents.has(name)) contents.set(name, new Map());
      const bucket = contents.get(name);
      return {
        async keys() { return [...bucket.keys()].map(location => new Request(location)); },
        async addAll(requests) {
          for (const req of requests) {
            assert.ok(req.url.startsWith(scope));
            assert.match(req.integrity, /^sha256-/);
            assert.equal(req.cache, "reload");
          }
          if (reject) throw new Error("partial release");
          for (const req of requests) bucket.set(req.url, req.url);
          actions.push("cached");
        },
      };
    },
    async keys() { return [...contents.keys()]; },
    async delete(name) { return contents.delete(name); },
    async match(location, { cacheName }) {
      const entry = contents.get(cacheName)?.get(location);
      if (entry) return new Response(entry.endsWith("/workbook.pdf") ? "%PDF-test" : entry);
    },
  };
  const self = {
    registration: { scope },
    addEventListener(type, handler) { events[type] = handler; },
    skipWaiting: async () => actions.push("installed"),
    clients: { claim: async () => actions.push("claimed") },
  };
  const env = { self, URL, Request, Response, caches, fetch() { throw new Error("network unavailable"); } };
  const { current, paths } = runInNewContext(worker + "\n({ current, paths: Object.keys(FILES) })", env);
  const dispatch = (type, info = {}) => {
    let promise;
    const capture = value => { promise = value; };
    events[type]({ ...info, waitUntil: capture, respondWith: capture });
    return promise;
  };
  const get = (name, init) => dispatch("fetch", { request: new Request(url(name), init) });
  const ask = async type => {
    let answer;
    await dispatch("message", { data: { type }, ports: [{ postMessage(result) { answer = result; } }] });
    return answer;
  };
  return { current, contents, previous, unrelated, paths, actions, get, dispatch, ask };
}

test("离线版本覆盖全部课程、延迟加载字库、图标、字体和 PDF", async () => {
  assert.equal(worker, await buildWorker(), "资源已变化，请运行 node scripts/sync-pwa.mjs");
  const { paths } = simulate();
  for (const name of ["index.html", "manifest.webmanifest", "pwa.js", "workbook.pdf", "style.css", "print.js"]) {
    assert.ok(paths.includes(name), name);
  }
  for (const name of await readdir(file("assets"))) {
    if (!name.startsWith(".")) assert.ok(paths.includes("assets/" + name), name);
  }
});

test("新版本完全缓存后才激活，清理只影响本项目", async () => {
  const app = simulate();
  await app.dispatch("install");
  assert.deepEqual(app.actions, ["cached", "installed"]);
  assert.ok(app.contents.has(app.previous));
  await app.dispatch("activate");
  assert.equal(app.actions.at(-1), "claimed");
  assert.ok(!app.contents.has(app.previous));
  assert.ok(app.unrelated.every(key => app.contents.has(key)));
  assert.equal((await app.ask("STATUS")).complete, true);
});

test("不完整的新版本不接管页面，也不删除旧的离线资料", async () => {
  const app = simulate(true);
  await assert.rejects(app.dispatch("install"), /partial release/);
  assert.equal(app.actions.length, 0);
  assert.equal(app.contents.has(app.previous), true);
  assert.equal(app.contents.has(app.current), false);
});

test("离线刷新课程和分享链接，跳过站外或其他项目的请求", async () => {
  const app = simulate();
  await app.dispatch("install");
  for (const path of ["", "#半", "?pwa=1#清", "index.html#偏旁/车/辆"]) {
    assert.equal(await (await app.get(path)).text(), url("index.html"));
  }
  for (const key of app.paths) assert.ok((await app.get(key)).ok, key);
  for (const path of ["../another/", "https://example.com/", "unknown", "sw.js"]) {
    assert.equal(app.get(path), undefined);
  }
  assert.equal(app.get("app.js", { method: "POST" }), undefined);
});

test("离线资料丢失时可以检测并修复", async () => {
  const app = simulate();
  await app.dispatch("install");
  app.contents.get(app.current).delete(url("assets/library-more.js"));
  assert.equal((await app.ask("STATUS")).complete, false);
  assert.equal((await app.ask("REPAIR")).complete, true);
  assert.ok((await app.get("assets/library-more.js")).ok);
});

test("支持 PDF 的首段、尾段及超出范围的请求", async () => {
  const app = simulate();
  await app.dispatch("install");
  const slice = range => app.get("workbook.pdf", { headers: { Range: range } });
  const header = await slice("bytes=0-4");
  assert.equal(header.status, 206);
  assert.equal(header.headers.get("Content-Range"), "bytes 0-4/9");
  assert.equal(await header.text(), "%PDF-");
  assert.equal(await (await slice("bytes=-4")).text(), "test");
  assert.equal(await (await slice("bytes=5-")).text(), "test");
  assert.equal((await slice("bytes=20-")).status, 416);
});
