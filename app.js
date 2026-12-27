const byId = id => document.getElementById(id);
const specialGroup = lessons.length - 1;
const indexByChar = new Map(lessons.flatMap(lesson => lesson.examples.map(ex => [ex.char, ex])));
const catalog = byId("catalog");
const player = new BrushPlayer(byId("writing"), updateControls);
const compact = window.matchMedia("(max-width: 940px)");
let selected;

function charButton(ex, pronunciation = false) {
  return `<button class="letter" data-char="${ex.char}" aria-label="${ex.char}，${ex.pinyin}">
    <span class="glyph">${glyphSvg(ex.char)}</span>
    ${pronunciation ? `<span class="pinyin" lang="zh-Latn">${ex.pinyin}</span>` : ""}
  </button>`;
}

function renderIndex() {
  byId("rules").innerHTML = lessons.slice(0, specialGroup).map((lesson, i) => `
    <button class="rule-link" data-group="${i}">
      <span class="ordinal" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
      ${lesson.title}
      <svg class="icon" aria-hidden="true"><use href="#chev"/></svg>
    </button>`).join("");
  byId("specials").innerHTML = lessons[specialGroup].examples.map(ex => charButton(ex)).join("");
  byId("all-letters").innerHTML = lessons.map((lesson, i) => `
    <div class="catalog-row">
      <button class="group-label" data-group="${i}">${lesson.title}</button>
      ${lesson.examples.map(ex => charButton(ex)).join("")}
    </div>`).join("");
}

function display(ex, { save = false, animate = false } = {}) {
  const lesson = lessons[ex.group];
  if (selected?.group !== ex.group) {
    byId("rule").textContent = lesson.title;
    byId("rule").toggleAttribute("data-long", lesson.title.length > 4);
    // Keep the three selectors in place when switching between short and long examples.
    byId("options").closest(".study").classList.toggle("dense", lesson.examples.some(item => item.strokes.length > 5));
    byId("guidance").textContent = lesson.description;
    byId("options").innerHTML = lesson.examples.map(item => charButton(item, true)).join("");
  }
  selected = ex;
  document.querySelectorAll("[data-char]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.char === ex.char));
  });
  document.querySelectorAll("[data-group]").forEach(button => {
    button.setAttribute("aria-current", String(Number(button.dataset.group) === ex.group));
  });
  byId("tip").textContent = ex.tip;
  byId("steps").innerHTML = ex.strokes.map((stroke, i) => `
    <button class="unit" data-index="${i}" aria-label="第 ${i + 1} 笔，${stroke}">
      <span class="tile">${glyphSvg(ex.char, i, true)}</span>
      <span class="stroke-name"><span class="number">${i + 1}</span>${stroke}</span>
    </button>`).join("");
  byId("back").disabled = ex.group === 0;
  byId("forward").disabled = ex.group === specialGroup;
  document.title = `${ex.char} · ${lesson.title} | 汉字笔顺`;
  player.load(ex);
  if (save && charFromURL()?.char !== ex.char) {
    history.pushState(null, "", "#" + encodeURIComponent(ex.char));
  }
  if (animate && !player.reduced.matches) player.play();
}

function updateControls({ example, mode, index }) {
  const total = example.strokes.length;
  const playing = mode === "playing";
  const ended = mode === "finished" || (mode === "step" && index === total - 1);
  const active = !["finished", "preview"].includes(mode);
  const step = `第 ${index + 1} 笔`;
  byId("counter").textContent = active ? `${step} / 共 ${total} 画` : `共 ${total} 画`;
  byId("play-label").textContent = playing ? "暂停" : ended ? "重新播放" : active ? "继续播放" : "播放笔顺";
  byId("play-symbol").setAttribute("href", playing ? "#stop" : ended ? "#again" : "#go");
  byId("previous").disabled = index <= 0;
  byId("next").disabled = index === total - 1;
  for (const button of byId("steps").children) {
    const isCurrent = active && Number(button.dataset.index) === index;
    button.setAttribute("aria-pressed", String(isCurrent));
  }
  const description = active ? `${step}，${example.strokes[index]}`
    : `共 ${total} 画，${example.strokes.join("、")}`;
  byId("writing").setAttribute("aria-label", `${example.char}，${description}`);
  byId("status").textContent = `${example.char}，${description}${mode === "paused" ? "，已暂停" : ""}`;
}

function charFromURL() {
  try {
    return indexByChar.get(decodeURIComponent(location.hash.slice(1)));
  } catch {
    return undefined;
  }
}

function choose(ex, event) {
  const fromCatalog = catalog.open;
  if (fromCatalog) catalog.close();
  if (compact.matches && !byId("options").contains(event.target)) {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  display(ex, { save: true, animate: event.detail > 0 });
  if (fromCatalog && event.detail === 0) byId("demo").focus({ preventScroll: true });
}

function goToStroke(index) {
  player.jump(index);
  // On short screens a lower row can be visible while the model is offscreen.
  const writing = byId("writing").getBoundingClientRect();
  if (writing.top < 0 && writing.height + 80 < window.innerHeight) {
    window.scrollBy({ top: writing.top - 10, behavior: "instant" });
  }
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.char) {
    choose(indexByChar.get(button.dataset.char), event);
  } else if (button.dataset.group !== undefined) {
    choose(lessons[Number(button.dataset.group)].examples[0], event);
  } else if (button.dataset.index !== undefined) {
    goToStroke(Number(button.dataset.index));
  }
});

byId("play").addEventListener("click", () => player.mode === "playing" ? player.pause() : player.play());
byId("previous").addEventListener("click", () => goToStroke(player.index - 1));
byId("next").addEventListener("click", () => goToStroke(player.index + 1));
byId("speed").addEventListener("change", event => { player.speed = Number(event.target.value); });
byId("back").addEventListener("click", event => choose(lessons[selected.group - 1].examples[0], event));
byId("forward").addEventListener("click", event => choose(lessons[selected.group + 1].examples[0], event));
byId("open-index").addEventListener("click", () => {
  player.pause();
  catalog.showModal();
  catalog.querySelector('[aria-pressed="true"]').scrollIntoView({ block: "nearest" });
});
byId("dismiss").addEventListener("click", () => catalog.close());
catalog.addEventListener("click", event => {
  if (event.target !== catalog) return;
  const box = catalog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) catalog.close();
});
window.addEventListener("hashchange", () => {
  if (location.hash === "#demo") return;
  if (catalog.open) catalog.close();
  display(charFromURL() ?? lessons[0].examples[0]);
});
document.addEventListener("visibilitychange", () => { if (document.hidden) player.pause(); });

// One A4 page per group, generated only when printing. The live animation
// never becomes the model in the worksheet, even if it was paused mid-stroke.
function prepareWorksheet() {
  player.pause();
  const lesson = lessons[selected.group];
  byId("worksheet").innerHTML = `
    <div class="worksheet-head"><strong>汉字笔顺</strong><span>姓名　____________　　日期　____________</span></div>
    <h2>${lesson.title}</h2>
    <p>${lesson.description}</p>
    ${lesson.examples.map(ex => `
      <section class="exercise">
        <div class="model">
          <span class="paper">${glyphSvg(ex.char)}</span>
          <div><strong>${ex.char}　${ex.pinyin}　·　${ex.strokes.length} 画</strong>
            <p>${ex.tip}</p>
          </div>
        </div>
        <div class="print-steps">
          ${ex.strokes.map((stroke, i) => `<span>${glyphSvg(ex.char, i, true)}${stroke}</span>`).join("")}
        </div>
        <div class="practice">
          ${Array.from({ length: 9 }, (_, i) => `<span class="paper">${i < 3 ? glyphSvg(ex.char) : ""}</span>`).join("")}
        </div>
      </section>`).join("")}`;
}

byId("print").addEventListener("click", () => {
  prepareWorksheet();
  window.print();
});
window.addEventListener("beforeprint", prepareWorksheet);
window.addEventListener("afterprint", () => byId("worksheet").replaceChildren());

renderIndex();
display(charFromURL() ?? lessons[0].examples[0]);
