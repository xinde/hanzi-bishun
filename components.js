// A part uses the actual strokes from its model. Indices need not be
// consecutive. For example, the frame of 国 consists of strokes 1, 2 and 8.
const components = componentTable.map(([id, family, names, samples]) => {
  const [name, ...aliases] = names.split("/");
  return { id, family, name, aliases, samples, length: samples[0][1].length };
});
const partById = new Map(components.map(part => [part.id, part]));
const commonIds = [
  350, 293, 334, 408, 427, 32, 13, 513, 171, 182, 368, 246,
  263, 200, 299, 471, 347, 348, 72, 290, 153, 502, 442, 330,
  41, 258, 516, 517, 376, 158, 159, 161,
];

const partTips = {
  11: "先写“力”，再补左点和右点。写“苏”时，先完成草字头。",
  12: "单写“半”最后一笔是竖。放到“判”左边时，这一笔向左下撇出。",
  13: "先写中间的点，再写左点，最后写横钩。注意和只有两画的秃宝盖区分。",
  32: "先写一横，再从左到右写两竖。简体字的草字头共三画。",
  41: "单写“车”先写下横，再写竖。做“辆”的左旁时先写竖，最后向右上提。",
  72: "左边的竖短，右边的竖钩长。做右旁时，通常先写左边的部件。",
  95: "反文旁先撇、横，再撇、捺。把第二笔横和第三笔撇分开写。",
  122: "横折、横之后，末笔竖折折钩连着写。做“张”的左旁时，字形要收窄。",
  148: "左边的竖和下面的横连成一笔竖折。先写框里的内容，最后再写这个框。",
  152: "“火”先点、短撇，再写长撇和捺。在“灯”的左边，末笔变成点。",
  153: "四点从左到右写。第一点向左下，后面三点向右下。",
  158: "“己”的左上角开口，第三笔从第二横的左端附近起笔。",
  159: "“已”半开口。第三笔从两横之间起笔，穿过第二横后向右弯钩。",
  161: "“巳”上部封口。第三笔从第一横左端起笔，竖向下穿过第二横再转弯。",
  169: "建之底只有两笔。跟走之底比较，开头少了一点。",
  171: "两个撇折各写一笔，最后是提。注意两次转向都不抬笔。",
  174: "单耳旁先写横折钩，再写竖。与双耳旁的第一笔对照着看。",
  182: "先写撇和三横，末笔是竖提，向下再向右上挑出。",
  192: "先写左上方的撇，再写横折钩。外框完成后再写里面。",
  200: "先竖，再横折，最后一横封口。做左旁时写得小一些，给右侧让位。",
  214: "两点水是点、提。三点水在两笔之间多写一个点。",
  230: "“马”第二笔是竖折折钩。做左旁时，最后一横变成提。",
  238: "先写点，再写左竖，最后写横折钩。写完“门”再写里面的字。",
  246: "比较“林”和“休”。木字旁在左，末笔改成点。在右边时，捺可以向外伸展。",
  258: "单写“牛”先长横后竖。做“物”的左旁时，第三笔写竖，第四笔写提。",
  263: "第一笔撇点要连写。写在“好”的左边时，最后一笔向右上提。",
  286: "第一横和竖折中间要插入别的笔画。看整字时，最后一笔才写外框的竖折。",
  290: "先写短撇和弯钩，再写左下的一撇。第二笔的弯钩写得长一些。",
  293: "先撇后竖，竖从撇的中段附近起笔。右边的位置留给另一个部件。",
  299: "“日”四画，先写竖和横折，再从上到下写两横。",
  322: "先撇，再横钩，最后写竖提。第二笔和第三笔要分开。",
  330: "点、横撇、竖、点，一共四画。与衣字旁相比，少了一撇。",
  333: "单写“手”先撇、横、横，再写竖钩。在字的左边常变成三画的提手旁。",
  334: "先写横和竖钩，最后从左下向右上写提。",
  347: "左耳旁和右耳旁都是横撇弯钩、竖。在“队”里先写，在“那”里后写。",
  348: "先写上下两撇，再从第二撇的中段向下写竖。",
  349: "“水”先写竖钩。作左旁时常变成三点水，放在下方还可以写成水字底。",
  350: "自上而下写两个点，最后一笔从左下向右上提。换个右旁，三点水的顺序不变。",
  364: "先写左竖，再写横折钩，下面留出开口。写好外框再写里面。",
  366: "先点，再横钩。和宝盖头比较，正上方少了一个点。",
  368: "“土”末笔是长横。做左旁时，这一横通常改成提。",
  375: "“王”先写两横，再写竖，最后写底横。做王字旁时，底横变成提。",
  376: "单看框有三笔。放回整字，前两笔先写，最下方的一横留在最后封口。",
  380: "“为”的两个读音笔顺相同，开头和最后各写一点。",
  406: "先写左点和卧钩，再从左到右补两点。做竖心旁时，笔画会变成三画。",
  408: "先写左点，再写右点，最后写竖。和“小”先写中间的顺序不同。",
  427: "先写点，再一笔写出横折提。转折和提起的地方都不抬笔。",
  442: "点、横撇、竖、撇、点。第四笔的撇是区分衣字旁和示字旁的关键。",
  466: "“雨”单写时第二笔是竖，作雨字头时变成点，第三笔也从横折钩变成横钩。",
  469: "前两笔都是横，第三笔写竖。放在左边时最后一笔向右上提。",
  471: "撇和横折钩先写，里面两横从上到下写。留意“明”中左日右月的先后。",
  502: "先左后右，两边都是撇、横、点，各写三笔。",
  510: "先横撇，再弯钩，最后写横。写在“孩”的左边，末笔变成提。",
  513: "先写被包住的部分，再写走之底。转弯的横折折撇只算一笔。",
  516: "足字旁先写“口”，再竖、横、竖、提。和单写“足”比较，最后两笔发生了变化。",
  517: "“起”和“赶”先写走字旁，再写右上部。走之底的书写顺序正好相反。",
  518: "“清、晴、情、请”共用右边的“青”。记住这八笔，只要替换左旁就能写出四个字。",
};

const connections = [
  [158, 159, 161], [349, 350, 351, 214], [406, 408, 407], [152, 153],
  [333, 334], [426, 427], [181, 182], [321, 322], [440, 442, 330],
  [292, 293, 348], [375, 469, 468], [169, 513, 517], [515, 516],
  [174, 347], [13, 366, 414], [200, 376, 364, 148, 286], [208, 11, 380],
  [41, 258, 368], [12, 11, 380], [122, 159, 341], [350, 299, 408, 518],
];

function relatedParts(part) {
  const ids = connections.find(group => group.includes(part.id)) ??
    (part.family ? components.filter(p => p.family === part.family).map(p => p.id) : []);
  return ids.filter(id => id !== part.id).map(id => partById.get(id));
}

function findParts(query = "", filter = "common") {
  const search = query.trim().toLowerCase();
  const choices = !search && filter === "common" ? commonIds.map(id => partById.get(id)) : components;
  const result = [];
  for (const part of choices) {
    if (filter === "extra" && part.family) continue;
    if (filter === "standard" && !part.family) continue;
    if (Number(filter) > 0 && part.length !== Number(filter)) continue;
    const terms = [part.name, ...part.aliases];
    const sample = search && part.samples.find(([char]) => char === search);
    // An exact character lookup follows the pen, even if the source table
    // lists the names alphabetically. A frame may resume after its contents.
    const rank = !search || terms.includes(search) ? 0 : sample ? 1 :
      terms.some(v => v.includes(search)) ? 2 : 3;
    if (rank !== 3) result.push({ rank, part, first: sample ? sample[1][0] : 0 });
  }
  return result.sort((a, b) => a.rank - b.rank || a.first - b.first ||
    Number(commonIds.includes(b.part.id)) - Number(commonIds.includes(a.part.id))).map(hit => hit.part);
}

// A subpart can occur entirely inside a larger component. In 呢, for
// instance, 尸 and 匕 are inside 尼, not two extra steps after writing 尼.
function partsWithin(word, found = findParts(word)) {
  const total = readings[word]?.[2].length;
  if (!total) return [];
  const hits = found.flatMap(part => {
    const indices = part.samples.find(([char]) => char === word)?.[1];
    return indices && indices.length < total ? [{ part, indices }] : [];
  }).sort((a, b) => a.indices[0] - b.indices[0] || b.indices.length - a.indices.length);
  return hits.map(hit => {
    const parent = hits.find(other => other.indices.length > hit.indices.length &&
      hit.indices.every(index => other.indices.includes(index)));
    return { part: hit.part, parent: parent?.part };
  });
}

// Preserve the relative geometry of the strokes. Only move the SVG viewport.
function isolate(char, indices) {
  const source = glyphs[char];
  if (indices.length === source.strokes.length) return char;
  const key = char + "-" + indices.join("-");
  if (glyphs[key]) return key;
  const strokes = indices.map(i => source.strokes[i]);
  const coords = strokes.join(" ").match(/-?\d+(?:\.\d+)?/g).map(Number);
  const xs = coords.filter((_, index) => index % 2 === 0);
  const ys = coords.filter((_, index) => index % 2 !== 0);
  const left = Math.min(...xs), right = Math.max(...xs);
  const top = 900 - Math.max(...ys), bottom = 900 - Math.min(...ys);
  const size = Math.max(340, right - left, bottom - top) * 1.14;
  glyphs[key] = {
    strokes, medians: indices.map(i => source.medians[i]),
    viewBox: [(left + right - size) / 2, (top + bottom - size) / 2, size, size].join(" "),
  };
  return key;
}

function partWriting(part, sample) {
  const [source, indices] = sample;
  const [pinyin, names] = readings[source];
  const char = isolate(source, indices);
  const whole = source === char;
  return {
    char, label: whole ? source : part.name, part, source, sample,
    pinyin: whole ? pinyin : "单练", strokes: indices.map(i => names.split(" ")[i]),
    tip: partTips[part.id] ?? (whole ? `从第一笔开始，依次写出${names.replaceAll(" ", "、")}。` :
      `这是“${source}”里的${part.name}。对照整字，看它从第 ${indices[0] + 1} 笔开始写。`),
  };
}

function positions(indices) {
  if (indices.length === 1) return `第 ${indices[0] + 1} 笔`;
  if (indices.at(-1) - indices[0] + 1 === indices.length) {
    return `第 ${indices[0] + 1} 至 ${indices.at(-1) + 1} 笔`;
  }
  return `第 ${indices.map(i => i + 1).join("、")} 笔`;
}

function componentLesson(part, requested) {
  if (part.id === 159) {
    return {
      part, title: "己、已、巳",
      description: "前两笔相同，第三笔从不同的高度起笔。",
      examples: [158, 159, 161].map(id => {
        const form = partById.get(id);
        return partWriting(form, form.samples[0]);
      }),
    };
  }
  const primary = partWriting(part, part.samples[0]);
  // Retain an exact lookup even if more than four examples share a part.
  const eligible = part.samples.filter(([char]) => char !== primary.char);
  const chosen = eligible.slice(0, 4);
  const linked = eligible.find(([char]) => char === requested);
  if (linked && !chosen.includes(linked)) chosen[chosen.length - 1] = linked;
  const models = chosen.map(sample => {
    const [char, indices] = sample;
    const [pinyin, names] = readings[char];
    const strokes = names.split(" ");
    const partOrder = indices.map(i => strokes[i]);
    const similar = n => n.replace(/^(?:短撇|长撇)$/, "撇");
    const changed = partOrder.flatMap((stroke, i) => similar(stroke) !== similar(primary.strokes[i]) ? [i] : []);
    const detail = changed.length === 1 && primary.char.length === 1
      ? `单写“${primary.char}”时，第 ${changed[0] + 1} 笔是${primary.strokes[changed[0]]}。写进“${char}”后，这一笔变成${partOrder[changed[0]]}。`
      : `“${char}”的${positions(indices)}是${part.name}，依次写${partOrder.join("、")}。`;
    return {
      char, pinyin, strokes, marked: indices, sample, part,
      tip: partTips[part.id] ?? detail,
    };
  });
  const caption = models.length ? `看看“${models.map(m => m.char).join("、")}”里标红的部分。`
    : `这个部件共 ${part.length} 画，点分解图可逐笔查看。`;
  return { part, title: part.name, description: caption, examples: [primary, ...models] };
}
