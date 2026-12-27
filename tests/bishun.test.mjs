import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = ["assets/glyphs.js", "lessons.js", "player.js"]
  .map(name => readFileSync(new URL("../" + name, import.meta.url), "utf8")).join("\n");
const { lessons, glyphs, penPath } = runInNewContext(source + "\n({lessons, glyphs, penPath})");
const examples = lessons.flatMap(group => group.examples);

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
};
const type = {
  横: 1, 提: 1, 竖: 2, 竖钩: 2, 撇: 3, 短撇: 3, 长撇: 3, 点: 4, 捺: 4,
  // 本组仅“子”的弯钩。楷书教学称弯钩，规范“好”字第五笔的序号为 2。
  弯钩: 2, 撇点: 5, 横撇: 5, 横折: 5, 横折钩: 5, 竖折: 5, 横折折撇: 5, 卧钩: 5,
};

test("八组规律和一组易错字，每组恰有三个不同的例字", () => {
  assert.equal(lessons.length, 9);
  assert.ok(lessons.every((lesson, i) => lesson.examples.length === 3 &&
    lesson.examples.every(ex => ex.group === i && ex.tip && ex.pinyin)));
  assert.equal(examples.length, 27);
  assert.deepEqual(new Set(examples.map(ex => ex.char)), new Set(Object.keys(codes)));
  assert.deepEqual(new Set(Object.keys(glyphs)), new Set(Object.keys(codes)));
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
