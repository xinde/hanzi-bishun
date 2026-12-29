// Always print complete strokes, including when the animation is paused.
function exercise(ex) {
  const parts = ex.phases?.map(p => p.name).join(" → ");
  const count = ex.strokes.length;
  const columnGap = count <= 8 ? 5 : count <= 12 ? 2 : 1;
  return `
    <section class="exercise">
      <div class="model">
        <span class="paper">${glyphSvg(ex.char, null, false, ex.marked)}</span>
        <div>
          <strong>${ex.label || ex.char}　${ex.pinyin}　·　${count} 画</strong>
          ${parts ? `<span class="formula">${parts}</span>` : ""}
          <p>${ex.marked ? `“${ex.char}”的${positions(ex.marked)}是${ex.part.name}。` : ex.tip}</p>
        </div>
      </div>
      <div class="print-steps" style="--gap:${columnGap}mm;--cells:${Math.max(8, count)}">
        ${ex.strokes.map((stroke, i) => `<span>${glyphSvg(ex.char, i, true)}${stroke}</span>`).join("")}
      </div>
      <div class="practice">
        ${Array.from({ length: 9 }, (_, i) => `<span class="paper">${i < 3 ? glyphSvg(ex.char) : ""}</span>`).join("")}
      </div>
    </section>`;
}

function prepareWorksheet() {
  if (!lesson) return;
  player.pause();
  let models = lesson.examples;
  if (lesson.part && partOnly) {
    models = [partWriting(lesson.part, selected.sample), selected];
  }
  const sheets = [];
  for (let i = 0; i < models.length; i += 3) {
    sheets.push(`<div class="print-page">
      <div class="worksheet-head"><strong>汉字笔顺</strong><span>姓名　____________　　日期　____________</span></div>
      <h2>${lesson.title}</h2>
      <p>${lesson.description}</p>
      ${models.slice(i, i + 3).map(exercise).join("")}
    </div>`);
  }
  byId("worksheet").innerHTML = sheets.join("");
  const base = Workbook.home(location.href);
  if (!base) return;
  for (const [i, sheet] of [...byId("worksheet").children].entries()) {
    const first = models[i * 3].char;
    const key = lesson.part
      ? partKey(lesson.part.id, partOnly ? selected.char : first.length === 1 ? first : "")
      : first;
    sheet.append(Workbook.printFooter(base, key));
  }
}

byId("print").addEventListener("click", () => window.print());
window.addEventListener("beforeprint", prepareWorksheet);
window.addEventListener("afterprint", () => byId("worksheet").replaceChildren());
