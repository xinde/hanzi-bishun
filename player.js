// The outlines and their pen paths share a 1024-unit em, with y increasing up.
const glyphTransform = "translate(0 900) scale(1 -1)";

function glyphSvg(char, last = null, showNewInk = false, marked = null) {
  const { strokes, viewBox = "0 0 1024 1024" } = glyphs[char];
  const through = last ?? strokes.length - 1;
  const paths = strokes.slice(0, through + 1).map((d, i) =>
    `<path d="${d}" fill="${(showNewInk && i === through) || marked?.includes(i) ? "var(--red)" : "currentColor"}"/>`
  ).join("");
  return `<svg viewBox="${viewBox}" aria-hidden="true"><g transform="${glyphTransform}">${paths}</g></svg>`;
}

// Extend each median so the moving front starts and finishes outside the ink.
// A clipPath keeps the pen inside the actual outline, even on a hook or turn.
function penPath(points) {
  const extend = ([x, y], [x2, y2]) => {
    const factor = 96 / (Math.hypot(x - x2, y - y2) || 1);
    return [x + (x - x2) * factor, y + (y - y2) * factor];
  };
  const line = [extend(points[0], points[1]), ...points,
    extend(points.at(-1), points.at(-2))];
  const d = "M" + line.map(p => p.join(" ")).join(" L");
  const length = points.slice(1).reduce((sum, [x, y], i) =>
    sum + Math.hypot(x - points[i][0], y - points[i][1]), 0);
  return { d, duration: Math.min(1480, 340 + length * 0.8) };
}

class BrushPlayer {
  constructor(target, onChange) {
    this.target = target;
    this.onChange = onChange;
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.speed = 1;
    this.frame = 0;
    this.tick = this.tick.bind(this);
  }

  load(example) {
    cancelAnimationFrame(this.frame);
    this.example = example;
    const { strokes, medians, viewBox = "0 0 1024 1024" } = glyphs[example.char];
    this.range = null;
    this.paths = medians.map(penPath);
    this.target.innerHTML = `<svg viewBox="${viewBox}" aria-hidden="true">
      <g transform="${glyphTransform}">
        ${strokes.map((d, i) => `<clipPath id="stroke-${i}">
          <path d="${d}"/>
        </clipPath>`).join("")}
        ${strokes.map(d => `<path class="base" d="${d}"/>`).join("")}
        <path class="brush" fill="none" stroke="var(--red)" stroke-width="190"
          stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1"/>
      </g></svg>`;
    this.ink = [...this.target.querySelectorAll(".base")];
    this.brush = this.target.querySelector(".brush");
    this.mode = "preview";
    this.index = -1;
    this.elapsed = 0;
    this.paint();
  }

  paint() {
    const preview = this.mode === "preview" || this.mode === "finished";
    const active = this.index;
    this.ink.forEach((path, i) => {
      const written = preview || i < active;
      const current = i === active && this.mode === "step";
      const inPart = this.range && i >= this.range.start && i < this.range.end;
      const highlight = preview && this.example.marked?.includes(i) ||
        (inPart && (this.mode === "section" || i < active));
      path.setAttribute("fill", current || highlight ? "var(--red)" : written ? "currentColor" : "var(--ghost)");
    });
    if (this.mode === "playing" || this.mode === "paused") {
      this.brush.setAttribute("d", this.paths[active].d);
      this.brush.setAttribute("clip-path", `url(#stroke-${active})`);
      this.brush.removeAttribute("display");
      this.trace();
    } else {
      this.brush.setAttribute("display", "none");
    }
    this.onChange(this);
  }

  trace() {
    const progress = Math.min(1, this.elapsed / this.paths[this.index].duration);
    const reveal = this.reduced.matches ? 1 : progress;
    this.brush.setAttribute("stroke-dashoffset", String(1 - reveal));
    // Ensure the small flared ends omitted by a median are always filled.
    if (reveal === 1) this.ink[this.index].setAttribute("fill", "var(--red)");
  }

  jump(index) {
    if (index < 0 || index >= this.paths.length) return;
    cancelAnimationFrame(this.frame);
    this.range = null;
    this.index = index;
    this.mode = "step";
    this.elapsed = 0;
    this.paint();
  }

  studyRange(range, animate) {
    cancelAnimationFrame(this.frame);
    this.range = range;
    this.index = animate ? range.start : range.end - 1;
    this.elapsed = 0;
    this.mode = animate ? "paused" : "section";
    if (animate) this.play();
    else this.paint();
  }

  play() {
    if (this.mode === "playing") return;
    if (this.mode !== "paused") {
      this.range = null;
      this.index = this.mode === "step" && this.index < this.paths.length - 1 ? this.index + 1 : 0;
      this.elapsed = 0;
    }
    this.mode = "playing";
    this.previousTime = null;
    this.paint();
    this.frame = requestAnimationFrame(this.tick);
  }

  pause() {
    if (this.mode !== "playing") return;
    cancelAnimationFrame(this.frame);
    this.mode = "paused";
    this.paint();
  }

  tick(timestamp) {
    if (this.mode !== "playing") return;
    if (this.previousTime !== null) {
      this.elapsed += Math.min(100, timestamp - this.previousTime) * this.speed;
    }
    this.previousTime = timestamp;
    const hold = this.index === this.paths.length - 1 ? 480 : 280;
    const strokeTime = this.paths[this.index].duration + hold;
    if (this.elapsed < strokeTime) {
      this.trace();
    } else if (this.range && this.index + 1 === this.range.end) {
      this.mode = "section";
      this.paint();
      return;
    } else if (this.index + 1 < this.paths.length) {
      this.elapsed -= strokeTime;
      this.index++;
      this.paint();
    } else {
      this.mode = "finished";
      this.paint();
      return;
    }
    this.frame = requestAnimationFrame(this.tick);
  }
}
