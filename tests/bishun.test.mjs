import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = ["assets/glyphs.js", "lessons.js", "player.js", "catalog.js", "structures.js", "components.js"]
  .map(name => readFileSync(new URL("../" + name, import.meta.url), "utf8")).join("\n");
const context = {};
const { lessons, structures, glyphs, penPath, components, readings, findParts, componentLesson, isolate, partsWithin } =
  runInNewContext(source + "\n({lessons, structures, glyphs, penPath, components, readings, findParts, componentLesson, isolate, partsWithin})", context);
const examples = lessons.flatMap(group => group.examples);
const allExamples = [...examples, ...structures.flatMap(group => group.examples)];
const courseChars = Object.keys(glyphs);
for (const name of ["glyphs", "common", "more"]) {
  runInNewContext(readFileSync(new URL(`../assets/library-${name}.js`, import.meta.url), "utf8"), context);
}

// 手工对照 GF 0023-2020 的序号式笔顺。独立于界面显示的笔画名称。
const codes = {
  木: "1234", 十: "12", 土: "121",
  人: "34", 大: "134", 八: "34",
  三: "111", 天: "1134", 京: "41251234",
  林: "12341234", 明: "25113511", 好: "531521",
  月: "3511", 同: "251251", 内: "2534",
  国: "25112141", 回: "252511", 日: "2511",
  小: "234", 水: "2534", 山: "252",
  近: "3312454", 过: "124454", 凶: "3452",
  火: "4334", 方: "4153", 必: "45434",
  半: "43112", 办: "5344", 为: "4354",
  弓: "515", 已: "515", 呢: "25151335",
};
const type = {
  横: 1, 提: 1, 竖: 2, 竖钩: 2, 撇: 3, 短撇: 3, 长撇: 3, 点: 4, 捺: 4,
  // 本组仅“子”的弯钩。楷书教学称弯钩，规范“好”字第五笔的序号为 2。
  弯钩: 2, 撇点: 5, 横撇: 5, 横折: 5, 横折钩: 5, 竖折: 5, 横折折撇: 5, 卧钩: 5,
  竖折折钩: 5, 竖弯钩: 5,
};

test("八组规律和三组易错字，每组恰有三个不同的例字", () => {
  assert.equal(lessons.filter(item => !item.special).length, 8);
  assert.equal(lessons.filter(item => item.special).length, 3);
  assert.ok(lessons.every((lesson, i) => lesson.examples.length === 3 &&
    lesson.examples.every(ex => ex.group === i && ex.tip && ex.pinyin)));
  assert.equal(examples.length, 33);
  assert.deepEqual(new Set(examples.map(ex => ex.char)), new Set(Object.keys(codes)));
  assert.deepEqual(new Set(courseChars), new Set(allExamples.map(ex => ex.char)));
});

for (const { char, strokes } of examples) {
  test(char + " 的笔画顺序、轮廓和动画路径一致", () => {
    assert.equal(strokes.map(name => type[name]).join(""), codes[char]);
    const data = glyphs[char];
    assert.equal(data.strokes.length, strokes.length);
    assert.equal(data.medians.length, strokes.length);
    for (const [i, points] of data.medians.entries()) {
      assert.match(data.strokes[i], /^M[\d., MQLCZ-]+Z$/);
      assert.ok(points.length > 1 && points.every(p => p.length === 2 && p.every(Number.isFinite)));
      const { d, duration } = penPath(points);
      assert.doesNotMatch(d, /NaN|Infinity/);
      assert.ok(duration > 340 && duration <= 1480);
    }
  });
}

test("火的第二笔从右上落笔，第三笔从中间起笔且更长", () => {
  const [, short, long] = glyphs.火.medians;
  const length = points => Math.hypot(points[0][0] - points.at(-1)[0], points[0][1] - points.at(-1)[1]);
  assert.ok(short[0][0] > 512 && short[0][0] > long[0][0]);
  assert.ok(length(short) < length(long));
  assert.equal(examples.find(ex => ex.char === "火").strokes.join("、"), "点、短撇、长撇、捺");
});

test("易错字中特殊的点、折、弯和钩不拆笔", () => {
  const expected = {
    半: "点 撇 横 横 竖", 办: "横折钩 撇 点 点", 为: "点 撇 横折钩 点",
    弓: "横折 横 竖折折钩", 已: "横折 横 竖弯钩", 呢: "竖 横折 横 横折 横 撇 撇 竖弯钩",
  };
  for (const [char, order] of Object.entries(expected)) {
    assert.equal(examples.find(ex => ex.char === char).strokes.join(" "), order);
  }
});

test("12 类合体结构和品字形共 39 字，所有分段按顺序覆盖每一笔", () => {
  assert.equal(structures.length, 13);
  assert.equal(allExamples.length, 72);
  assert.equal(new Set(allExamples.map(ex => ex.char)).size, 72);
  for (const [i, group] of [...lessons, ...structures].entries()) {
    assert.equal(group.examples.length, 3);
    for (const ex of group.examples) {
      assert.equal(ex.group, i);
      assert.equal(ex.strokes.join(" "), readings[ex.char][1], ex.char);
      if (!ex.phases && !group.structure) continue;
      let index = 0;
      for (const segment of ex.phases) {
        assert.equal(segment.start, index);
        assert.ok(segment.end > index);
        index = segment.end;
      }
      assert.equal(index, ex.strokes.length, ex.char);
    }
  }
});

test("514 个规范部件对应 441 组，每个例字的笔画编号、轮廓、中线数量一致", () => {
  const standard = components.filter(part => part.family);
  assert.equal(standard.length, 514);
  assert.equal(new Set(standard.map(part => part.family)).size, 441);
  assert.equal(components.length - standard.length, 30);
  assert.equal(new Set(components.map(p => p.name)).size, components.length);
  for (const [char, [pinyin, order, code]] of Object.entries(readings)) {
    assert.ok(pinyin && pinyin !== char, char);
    const strokes = order.split(" ");
    assert.equal(strokes.length, code.length, char);
    assert.equal(strokes.length, glyphs[char].strokes.length, char);
    assert.equal(strokes.length, glyphs[char].medians.length, char);
    for (const [i, stroke] of strokes.entries()) {
      if (stroke === "弯钩") assert.match(code[i], /[25]/);
      else assert.equal(String(type[stroke] ?? 5), code[i], char);
      const points = glyphs[char].medians[i];
      assert.ok(points.length >= 2, char);
      assert.doesNotMatch(penPath(points).d, /NaN|Infinity/);
    }
  }
});

test("独立练习使用原字的笔画，框内外穿插时保持规范顺序", () => {
  for (const [i, part] of components.entries()) {
    assert.equal(part.id, i + 1);
    for (const [char, indices] of part.samples) {
      assert.equal(indices.length, part.length);
      assert.ok(indices.every((index, pos) => index > (indices[pos - 1] ?? -1) && index < glyphs[char].strokes.length));
      const isolated = glyphs[isolate(char, indices)];
      assert.equal(isolated.strokes.length, part.length);
      assert.equal(isolated.medians.length, part.length);
      if (isolated.viewBox) assert.ok(isolated.viewBox.split(" ").map(Number).every(Number.isFinite));
    }
    assert.ok(componentLesson(part).examples.length > 0);
  }
  assert.equal(findParts("囗")[0].samples[0][1].join(), "0,1,7");
  assert.equal(findParts("匚")[0].samples[0][1].join(), "0,3");
});

test("用偏旁字形、常用别名及例字均能找到对应部件", () => {
  for (const alias of ["氵", "三点水", "江", "清"]) {
    assert.ok(findParts(alias).some(part => part.name === "三点水"));
  }
  assert.equal(findParts("亻")[0].name, "单人旁");
  assert.equal(findParts("走之")[0].name, "走之底");
  assert.equal(findParts("忄", "2").length, 0);
  assert.equal(findParts("忄", "3").length, 1);
  assert.equal(findParts("", "standard").length, 514);
  assert.equal(componentLesson(findParts("已")[0]).examples.map(ex => ex.char).join(""), "己已巳");
  assert.equal(findParts("树").map(part => part.name).join(""), "木又寸");
  assert.equal(findParts("清").map(part => part.name).join(""), "三点水青");
  assert.equal(findParts("远").map(part => part.name).join(""), "元走之底");
  assert.equal(partsWithin("呢").filter(hit => !hit.parent).map(hit => hit.part.name).join(""), "口尼");
  assert.equal(partsWithin("呢").filter(hit => hit.parent?.name === "尼").map(hit => hit.part.name).join(""), "尸匕");
  assert.equal(partsWithin("想").filter(hit => !hit.parent).map(hit => hit.part.name).join(""), "相心");
  for (const part of components) {
    for (const [char] of part.samples) {
      const { examples } = componentLesson(part, char);
      assert.ok(examples.length <= 5);
      assert.ok(examples.some(example => example.char === char), part.name + " " + char);
    }
  }
});

test("图形中线与规范笔顺一致，防止重新导入时还原为旧顺序", () => {
  for (const [char, [, , code]] of Object.entries(readings)) {
    glyphs[char].medians.forEach((points, i) => {
      const dx = points.at(-1)[0] - points[0][0];
      const dy = points[0][1] - points.at(-1)[1];
      const label = char + "第" + (i + 1) + "笔";
      if (code[i] === "1") assert.ok(dx >= 15 && dy < dx * 1.34, label);
      if (code[i] === "2") assert.ok(dy > 10 && Math.abs(dx) < dy * 1.3, label);
      if (code[i] === "3") assert.ok(dx < 20 && dy >= 5, label);
      if (code[i] === "4") assert.ok(dy > -20, label);
    });
  }
  assert.ok(glyphs.兜.medians[0][0][0] > glyphs.兜.medians[5][0][0]);
  assert.ok(glyphs.虐.medians[7].length > glyphs.虐.medians[8].length);
});
