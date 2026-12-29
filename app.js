const byId = id => document.getElementById(id);
const pages = [...lessons, ...structures];
const byChar = new Map(pages.flatMap(lesson => lesson.examples.map(ex => [ex.char, ex])));
const catalog = byId("catalog");
const player = new BrushPlayer(byId("writing"), updateControls);
const compact = window.matchMedia("(max-width: 940px)");
let selected, lesson, mode, requestId = 0;
const libraryLoads = new Map();
let partOnly = false;

function charButton(ex, pronunciation = false) {
  const label = ex.label ?? ex.char;
  return `<button class="letter${ex.marked ? " marked" : ""}" data-char="${ex.char}" aria-label="${label}，${ex.pinyin}">
    <span class="glyph">${glyphSvg(ex.char, null, false, ex.marked)}</span>
    ${pronunciation ? `<span class="pinyin">${ex.pinyin}</span>` : ""}
  </button>`;
}

function partButton(part, caption = false, word = "") {
  const match = part.samples.find(([char, indices]) => char === word && indices.length < readings[char][2].length);
  const key = match ? word : isolate(...part.samples[0]);
  const range = match ? positions(match[1]) : "";
  return `<button class="part-choice" data-part="${part.id}" aria-label="${part.name}，${part.length}画" title="${part.name} · ${part.length} 画">
    <span class="glyph">${glyphSvg(key, null, false, match?.[1])}</span>${caption ? `<span>${part.name}</span>` : ""}
    ${range ? `<small>${range}</small>` : ""}
  </button>`;
}

function renderNav() {
  for (const [target, groups] of [["rules", lessons.filter(item => !item.special)], ["structure-list", structures]]) {
    byId(target).innerHTML = groups.map((item, i) => `
      <button class="rule-link" data-group="${item.examples[0].group}">
        <span class="ordinal" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
        ${item.title}
        <svg class="icon" aria-hidden="true"><use href="#chev"/></svg>
      </button>`).join("");
  }
  byId("specials").innerHTML = lessons.filter(item => item.special)
    .map(item => `<div class="shortcut-set" role="group" aria-label="${item.title}">
      ${item.examples.map(ex => charButton(ex)).join("")}
    </div>`).join("");
  for (let i = 1; i <= 14; i++) byId("length-choice").add(new Option(i + " 画", i));
}

function changeMode(next) {
  if (next === mode) return;
  mode = next;
  const parts = mode === "parts";
  document.body.dataset.mode = mode;
  document.querySelectorAll(".modes a").forEach(link => {
    if (link.dataset.mode === mode) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  byId("part-nav").hidden = !parts;
  byId("structure-nav").hidden = mode !== "structure";
  byId("rule-nav").hidden = mode !== "rules";
  document.querySelector(".mobile-parts").hidden = !parts;
  byId("open-label").textContent = parts ? "查部件" : "例字总览";
  byId("open-index").setAttribute("aria-label", byId("open-label").textContent);
  byId("open-index").title = byId("open-label").textContent;
  byId("catalog-title").textContent = parts ? "查找部件" : "例字总览";
  byId("catalog").classList.toggle("lookup", parts);
  byId("all-letters").hidden = parts;
  byId("finder").hidden = !parts;
  byId("back").lastChild.textContent = parts ? "上一个" : "上一组";
  byId("forward").firstChild.textContent = parts ? "下一个" : "下一组";
  if (parts) {
    if (!byId("quick-parts").childElementCount) {
      byId("quick-parts").innerHTML = commonIds.map(id => partButton(partById.get(id))).join("");
    }
  } else {
    const groups = mode === "structure" ? structures : lessons;
    byId("all-letters").innerHTML = groups.map(item => `
      <div class="catalog-row">
        <button class="group-label" data-group="${item.examples[0].group}">${item.title}</button>
        ${item.examples.map(ex => charButton(ex)).join("")}
      </div>`).join("");
  }
}

function showSteps(ex) {
  byId("steps").innerHTML = ex.strokes.map((stroke, i) => `
    <button class="unit${ex.marked?.includes(i) ? " in-part" : ""}" data-index="${i}" aria-label="第 ${i + 1} 笔，${stroke}">
      <span class="tile">${glyphSvg(ex.char, i, true)}</span>
      <span class="stroke-name"><span class="number">${i + 1}</span>${stroke}</span>
    </button>`).join("");
  byId("steps").classList.toggle("many", ex.strokes.length > 8);
  byId("steps").classList.toggle("wide-labels", ex.strokes.some(stroke => stroke.length > 3));
  byId("steps").classList.toggle("six-wide", [11, 12, 16, 17, 18].includes(ex.strokes.length));
  byId("phases").hidden = !ex.phases;
  byId("phases").innerHTML = (ex.phases ?? []).map(({ name, start, end }, i) => {
    const part = Array.from({ length: end - start }, (_, pos) => start + pos);
    return `<button data-phase="${i}" aria-label="分段看${name}，${positions(part)}" title="${name} · ${positions(part)}">
      ${glyphSvg(ex.char, null, false, part)}<span>${name}</span>
    </button>`;
  }).join('<span class="flow-arrow" aria-hidden="true">→</span>');
  byId("part-focus").hidden = !selected.marked;
  if (selected.marked) {
    byId("part-position").textContent = `${selected.char} · ${positions(selected.marked)}`;
    byId("focus-switch").textContent = partOnly ? "放回整字" : "单练这部分";
    byId("focus-switch").setAttribute("aria-pressed", String(partOnly));
  }
  byId("tip").textContent = ex.tip;
  player.load(ex);
}

function reviewLinks(ex) {
  const direct = { 已: 159, 半: 12, 办: 11, 为: 380, 弓: 122, 火: 152, 水: 349, 木: 246 };
  if (direct[ex.char]) {
    return `<button data-part="${direct[ex.char]}" class="see-also">${ex.char === "已" ? "分清“己、已、巳”" : "看相关偏旁和例字"}<svg class="icon" aria-hidden="true"><use href="#chev"/></svg></button>`;
  }
  const matches = partsWithin(ex.char).filter(({ part, parent }) => !parent && part.length > 1);
  if (!matches.length) return "";
  return "<span>拆开练</span>" + matches.slice(0, 3).map(({ part }) =>
    `<button data-part="${part.id}" data-host="${ex.char}" class="drill">${part.name}</button>`
  ).join("");
}

function showPanel(item, ex, animate) {
  const part = item.part;
  changeMode(part ? "parts" : item.structure ? "structure" : "rules");
  if (lesson !== item) {
    byId("rule").textContent = item.title;
    byId("rule").toggleAttribute("data-long", item.title.length > 4);
    byId("guidance").textContent = item.description;
    byId("examples-label").textContent = part?.id === 159 ? "辨形" : part && item.examples.length > 1 ? "部件与例字" : "例字";
    byId("options").innerHTML = item.examples.map(example => charButton(example, true)).join("");
    byId("options").classList.toggle("numerous", item.examples.length > 3);
    byId("options").closest(".study").classList.toggle("dense", item.examples.some(a => a.strokes.length > 5));
  }
  lesson = item;
  selected = ex;
  partOnly = false;
  document.querySelectorAll("[data-char]").forEach(button => {
    button.setAttribute("aria-pressed", String(!button.closest("[hidden]") && button.dataset.char === ex.char));
  });
  document.querySelectorAll("[data-group]").forEach(button => {
    button.setAttribute("aria-current", String(Number(button.dataset.group) === ex.group));
  });
  byId("back").disabled = part ? part.id === 1 : ex.group === 0;
  byId("forward").disabled = part ? part.id === components.length : ex.group === pages.length - 1;
  const compare = part && part.id !== 159 ? relatedParts(part) : [];
  const related = compare.length ? `<span>比一比</span>${compare.map(other => partButton(other)).join("")}` : "";
  const more = part ? related : reviewLinks(ex);
  byId("compare").hidden = !more;
  byId("compare").innerHTML = more;
  byId("quick-parts").querySelectorAll("[data-part]").forEach(button => {
    button.setAttribute("aria-pressed", String(Number(button.dataset.part) === part?.id));
  });
  const name = ex.label || ex.char;
  document.title = `${name} · ${item.title === name ? "偏旁部件" : item.title} | 汉字笔顺`;
  showSteps(ex);
  if (animate && !player.reduced.matches) player.play();
}

function updateControls({ example, mode: state, index, range }) {
  const total = example.strokes.length;
  const playing = state === "playing";
  const ended = state === "finished" || (state === "step" && index === total - 1);
  const section = state === "section";
  const active = !["finished", "preview"].includes(state);
  const step = `第 ${index + 1} 笔`;
  byId("counter").textContent = section ? `${range.name} · ${range.end - range.start} 画`
    : active ? `${step} / 共 ${total} 画` : `共 ${total} 画`;
  byId("play-label").textContent = playing ? "暂停" : ended ? "重新播放"
    : section ? "播放整字" : active ? "继续播放" : "播放笔顺";
  byId("play-symbol").setAttribute("href", playing ? "#stop" : ended ? "#again" : "#go");
  byId("previous").disabled = index <= 0;
  byId("next").disabled = index === total - 1;
  for (const button of byId("steps").children) {
    const pos = Number(button.dataset.index);
    const isCurrent = section ? pos >= range.start && pos < range.end : active && pos === index;
    button.setAttribute("aria-pressed", String(isCurrent));
  }
  byId("phases").querySelectorAll("[data-phase]").forEach(button => {
    const segment = example.phases[Number(button.dataset.phase)];
    button.setAttribute("aria-pressed", String(active && index >= segment.start && index < segment.end));
  });
  const description = section ? range.name : active ? `${step}，${example.strokes[index]}` :
    `共 ${total} 画，${example.strokes.join("、")}`;
  const name = example.label || example.char;
  byId("writing").setAttribute("aria-label", `${name}，${description}`);
  byId("status").textContent = `${name}，${description}${state === "paused" ? "，已暂停" : ""}`;
}

// The larger character supplement is kept out of the initial lesson download.
function loadGlyphFile(name) {
  if (libraryLoads.has(name)) return libraryLoads.get(name);
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `assets/library-${name}.js`;
    script.onload = resolve;
    script.onerror = () => {
      libraryLoads.delete(name);
      script.remove();
      reject(new Error("部件字形加载失败"));
    };
    document.head.append(script);
  });
  libraryLoads.set(name, promise);
  return promise;
}

async function loadLibrary(part) {
  await Promise.all([loadGlyphFile("glyphs"), loadGlyphFile("common")]);
  if (part.samples.some(([char]) => !glyphs[char])) await loadGlyphFile("more");
}

function currentKey() {
  try { return decodeURIComponent(location.hash.slice(1)); }
  catch { return ""; }
}

function partKey(id, char) {
  return ["偏旁", partById.get(id).name, char].filter(Boolean).join("/");
}

async function navigate(key, { save = false, animate = false } = {}) {
  if (key === "demo") return;
  const request = ++requestId;
  const loading = byId("loading");
  loading.hidden = true;
  if (save && currentKey() !== key) {
    history.pushState(null, "", "#" + key.split("/").map(encodeURIComponent).join("/"));
  }
  const [root, lookup, word] = key.split("/");
  const target = root === "偏旁" ? lookup || "三点水" : key;
  const part = byChar.has(key) ? null : components.find(c => c.name === target || c.aliases.includes(target));
  if (part) {
    player.pause();
    if (!libraryLoads.size || part.samples.some(([char]) => !glyphs[char])) {
      loading.hidden = false;
      loading.textContent = "正在载入偏旁字形…";
    }
    try {
      await loadLibrary(part);
    } catch {
      if (request === requestId) {
        loading.hidden = false;
        loading.innerHTML = '部件字形未载入。<button id="retry">重新加载</button>';
      }
      return;
    }
    if (request !== requestId) return;
    loading.hidden = true;
    const item = lesson?.part === part && (!word || lesson.examples.some(e => e.char === word))
      ? lesson : componentLesson(part, word);
    const ex = item.examples.find(e => e.char === (word ?? part.name)) || item.examples[0];
    showPanel(item, ex, animate);
  } else {
    const ex = byChar.get(key) ?? lessons[0].examples[0];
    showPanel(pages[ex.group], ex, animate);
  }
}

function choose(key, event, animate = true) {
  const fromCatalog = catalog.open;
  if (fromCatalog) catalog.close();
  if (!byId("options").contains(event.target) &&
      (compact.matches || byId("demo").getBoundingClientRect().top < -20)) {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  navigate(key, { save: true, animate: animate && event.detail > 0 });
  if (fromCatalog && event.detail === 0) byId("demo").focus({ preventScroll: true });
}

function revealWriting() {
  const writing = byId("writing").getBoundingClientRect();
  if (writing.top < 0 && writing.height + 80 < innerHeight) {
    window.scrollBy({ top: writing.top - 10, behavior: "instant" });
  }
}

function goToStroke(index) {
  player.jump(index);
  revealWriting();
}

function browseParts() {
  const word = byId("search-parts").value.trim();
  const found = findParts(word, byId("length-choice").value);
  byId("part-count").textContent = found.length === components.length ?
    `514 个规范部件 · ${components.length - 514} 个常用补充` : found.length > 0 ?
      `找到 ${found.length} 个部件` : "没找到这个部件，试试偏旁的别名或换个例字。";
  if (byChar.has(word)) {
    const jump = document.createElement("button");
    jump.dataset.char = word;
    jump.textContent = `看“${word}”的笔顺`;
    byId("part-count").append(jump);
  }
  const hits = partsWithin(word, found);
  const children = hits.filter(hit => hit.parent);
  const subgroups = [...new Set(children.map(hit => hit.parent))];
  byId("part-results").classList.toggle("with-word", hits.length > 0);
  byId("part-results").innerHTML = found.filter(p => !children.some(hit => hit.part === p))
    .map(p => partButton(p, true, word)).join("") + subgroups.map(parent =>
      `<div class="nested-label">再拆“${parent.name}”</div>` +
      children.filter(hit => hit.parent === parent).map(hit => partButton(hit.part, true, word)).join("")
    ).join("");
  byId("part-results").querySelector(`[data-part="${lesson.part.id}"]`)?.setAttribute("aria-pressed", "true");
  byId("part-results").scrollTop = 0;
}

function openCatalog() {
  player.pause();
  if (mode === "parts") {
    byId("search-parts").value = "";
    byId("length-choice").value = "all";
    browseParts();
  }
  catalog.showModal();
  if (mode !== "parts") catalog.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
  else if (!compact.matches) byId("search-parts").focus();
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.char) {
    const key = lesson.part && byId("options").contains(button)
      ? partKey(lesson.part.id, button.dataset.char.length === 1 ? button.dataset.char : "") : button.dataset.char;
    choose(key, event, !lesson.part);
  } else if (button.dataset.group !== undefined) {
    choose(pages[Number(button.dataset.group)].examples[0].char, event);
  } else if (button.dataset.index !== undefined) {
    goToStroke(Number(button.dataset.index));
  } else if (button.dataset.phase !== undefined) {
    player.studyRange(selected.phases[Number(button.dataset.phase)], event.detail > 0 && !player.reduced.matches);
    revealWriting();
  } else if (button.dataset.part) {
    const id = Number(button.dataset.part);
    const keyword = byId("search-parts").value.trim();
    const host = button.dataset.host ||
      (catalog.open && partById.get(id).samples.some(([c]) => c === keyword) ? keyword : "");
    choose(partKey(id, host), event, false);
  } else if (button.hasAttribute("data-open-parts") || button.id === "open-index") {
    openCatalog();
  } else if (button.id === "retry") {
    navigate(currentKey());
  }
});

byId("focus-switch").addEventListener("click", () => {
  partOnly = !partOnly;
  showSteps(partOnly ? partWriting(lesson.part, selected.sample) : selected);
  revealWriting();
});
byId("play").addEventListener("click", () => player.mode === "playing" ? player.pause() : player.play());
byId("previous").addEventListener("click", () => goToStroke(player.index - 1));
byId("next").addEventListener("click", () => goToStroke(player.index + 1));
byId("speed").addEventListener("change", event => { player.speed = Number(event.target.value); });
for (const [id, delta] of [["back", -1], ["forward", 1]]) {
  byId(id).addEventListener("click", event => {
    const key = lesson.part ? partKey(lesson.part.id + delta) : pages[selected.group + delta].examples[0].char;
    choose(key, event, !lesson.part);
  });
}
byId("search-parts").addEventListener("input", browseParts);
byId("length-choice").addEventListener("change", browseParts);
byId("dismiss").addEventListener("click", () => catalog.close());
catalog.addEventListener("click", event => {
  if (event.target !== catalog) return;
  const box = catalog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) catalog.close();
});
window.addEventListener("hashchange", () => {
  if (catalog.open) catalog.close();
  navigate(currentKey());
});
document.addEventListener("visibilitychange", () => { if (document.hidden) player.pause(); });
renderNav();
const initialView = navigate(currentKey() === "demo" ? "" : currentKey());
