// A page's destination is its original lesson fragment on THIS site.
// Never copy session parameters, credentials or the current lesson's hash.
const Workbook = (() => {
  function home(href) {
    const base = new URL("./", href);
    if (!["https:", "http:"].includes(base.protocol)) return null;
    return new URL(base.origin + base.pathname);
  }

  function lessonURL(base, key) {
    const target = new URL(base);
    target.hash = key.split("/").map(encodeURIComponent).join("/");
    return target.href;
  }

  function matrix(url) {
    const code = BishunQR(url);
    const side = code.size + 8;
    const pixels = new Uint8Array(side * side).fill(255);
    for (let y = 0; y < code.size; y++) {
      for (let x = 0; x < code.size; x++) {
        if (code.getModule(x, y)) pixels[(y + 4) * side + x + 4] = 0;
      }
    }
    return { pixels, side };
  }

  // SVG keeps the modules aligned when the browser scales a printed page.
  function printFooter(base, key) {
    const url = lessonURL(base, key);
    const { pixels, side } = matrix(url);
    const path = [];
    pixels.forEach((pixel, i) => {
      if (!pixel) path.push(`M${i % side} ${Math.floor(i / side)}h1v1h-1z`);
    });
    const anchor = document.createElement("a");
    anchor.className = "worksheet-link";
    anchor.href = url;
    anchor.innerHTML = `<svg viewBox="0 0 ${side} ${side}" aria-hidden="true" shape-rendering="crispEdges"><path d="${path.join("")}"/></svg>
      <span>扫码或点击看本组笔顺<small></small></span>`;
    anchor.querySelector("small").textContent = base.href;
    return anchor;
  }

  // The 24-page source has one image and one link in each footer. Replace
  // their contents in place so the vector models, fonts and outline survive.
  async function render(bytes, base, keys) {
    const { PDFDocument, PDFName, PDFHexString, StandardFonts } = PDFLib;
    const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
    const sheets = pdf.getPages();
    if (keys.length !== sheets.length) throw new Error("Workbook and course page counts differ");
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const label = base.href.length > 96 ? base.href.slice(0, 93) + "..." : base.href;
    const width = font.widthOfTextAtSize(label, 9.4);
    const size = Math.min(9.4, 9.4 * 378 / width);
    const text = pdf.context.flateStream(
      `q BT 1 0 0 1 108 50.92 Tm /helv ${size.toFixed(2)} Tf .35 .332 .31 rg ${font.encodeText(label)} Tj ET Q\n`
    );
    for (const [i, sheet] of sheets.entries()) {
      const url = lessonURL(base, keys[i]);
      const { pixels, side } = matrix(url);
      const images = sheet.node.Resources().lookup(PDFName.of("XObject"));
      const streams = sheet.node.Contents();
      const links = sheet.node.Annots();
      if (images.keys().length !== 1 || streams.size() !== 7 || links.size() !== 1) {
        throw new Error("Unexpected workbook footer on page " + (i + 1));
      }
      const image = pdf.context.flateStream(pixels, {
        Type: "XObject", Subtype: "Image", Width: side, Height: side,
        ColorSpace: "DeviceGray", BitsPerComponent: 8, Interpolate: false,
      });
      pdf.context.assign(images.values()[0], image);
      // Stream 5 contains only the old URL. Replacing it removes the old text.
      pdf.context.assign(streams.get(5), text);
      const link = links.lookup(0);
      link.lookup(PDFName.of("A")).set(PDFName.of("URI"), PDFHexString.of(
        Array.from(url, ch => ch.charCodeAt(0).toString(16).padStart(2, "0")).join("")
      ));
      link.set(PDFName.of("Rect"), pdf.context.obj([41, 34, 108 + Math.max(136, Math.min(width, 378)), 92]));
      if (i % 4 === 3) await new Promise(resolve => setTimeout(resolve, 0));
    }
    pdf.setKeywords(["简体字", "笔顺", "田字格", "字帖", base.href]);
    return pdf.save();
  }
  return { home, lessonURL, printFooter, render };
})();

(() => {
  const book = document.getElementById("download");
  const base = Workbook.home(location.href);
  if (!base) return;
  const source = book.href;
  book.href = new URL("#workbook", base).href;
  book.removeAttribute("download");
  let library;
  function getLibrary() {
    if (library) return library;
    library = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "assets/pdf-lib.min.js";
      script.onload = resolve;
      script.onerror = () => {
        library = null;
        script.remove();
        reject(new Error("Could not load PDF library"));
      };
      document.head.append(script);
    });
    return library;
  }

  async function download() {
    if (book.hasAttribute("aria-busy")) return;
    book.setAttribute("aria-busy", "true");
    const label = book.querySelector("span");
    const error = document.getElementById("book-error");
    error.hidden = true;
    label.textContent = "正在生成…";
    try {
      const [response] = await Promise.all([fetch(source), getLibrary()]);
      if (!response.ok) throw new Error("Workbook unavailable");
      const data = await Workbook.render(await response.arrayBuffer(), base, pages.map(p => p.examples[0].char));
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([data], { type: "application/pdf" }));
      link.download = "汉字笔顺练习册.pdf";
      link.hidden = true;
      book.after(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch (err) {
      console.error("字帖生成失败", err);
      error.hidden = false;
    } finally {
      label.textContent = "下载整册";
      book.removeAttribute("aria-busy");
    }
  }

  book.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    download();
  });
  function fromLink() {
    if (location.hash !== "#workbook") return;
    history.replaceState(null, "", base.href);
    openCatalog();
    download();
  }
  window.addEventListener("hashchange", fromLink);
  fromLink();
})();
