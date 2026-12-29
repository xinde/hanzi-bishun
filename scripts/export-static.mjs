// Create a server-independent static site without any preprinted host in the workbook.
import { readFile, writeFile, copyFile, mkdir, readdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { buildWorker } from "./sync-pwa.mjs";
import PDFLib from "../assets/pdf-lib.min.js";

const root = new URL("../", import.meta.url);
if (!process.argv[2]) throw new Error("Specify a new output directory");
const destination = resolve(process.argv[2]);
await mkdir(destination, { recursive: true });
if ((await readdir(destination)).length) throw new Error("Use an empty directory for the export");
const output = pathToFileURL(destination + "/");

const source = await buildWorker();
const files = JSON.parse(source.split("const FILES = ")[1].split(";\n// END OFFLINE INDEX")[0]);
async function copy(name) {
  await copyFile(new URL(name, root), join(destination, name));
}
await mkdir(new URL("assets/", output));
await mkdir(new URL("licenses/", output));
for (const name of Object.keys(files)) {
  if (!["index.html", "manifest.webmanifest", "workbook.pdf"].includes(name)) await copy(name);
}
for (const name of await readdir(new URL("licenses/", root))) {
  if (name.endsWith(".txt")) await copy("licenses/" + name);
}

// Let the app identity default to the resolved start URL, including any path.
const manifest = JSON.parse(await readFile(new URL("manifest.webmanifest", root)));
delete manifest.id;
await writeFile(new URL("manifest.webmanifest", output), JSON.stringify(manifest, null, 2) + "\n");
const html = await readFile(new URL("index.html", root), "utf8");
await writeFile(new URL("index.html", output), html.replace('href="workbook.pdf"', 'href="workbook-source.bin"'));

// Leave the footer objects in place so the same browser renderer can fill them.
const { PDFDocument, PDFName, PDFString } = PDFLib;
const pdf = await PDFDocument.load(await readFile(new URL("workbook.pdf", root)), { updateMetadata: false });
for (const page of pdf.getPages()) {
  const images = page.node.Resources().lookup(PDFName.of("XObject"));
  pdf.context.assign(images.values()[0], pdf.context.flateStream(new Uint8Array([255]), {
    Type: "XObject", Subtype: "Image", Width: 1, Height: 1, ColorSpace: "DeviceGray", BitsPerComponent: 8,
  }));
  pdf.context.assign(page.node.Contents().get(5), pdf.context.flateStream("q Q\n"));
  page.node.Annots().lookup(0).lookup(PDFName.of("A")).set(PDFName.of("URI"), PDFString.of(""));
}
pdf.setKeywords(["简体字", "笔顺", "田字格", "字帖"]);
await writeFile(new URL("workbook-source.bin", output), await pdf.save());
await copy("sw.js");
await writeFile(new URL("sw.js", output), await buildWorker(output));
console.log("已导出静态网站", destination);
