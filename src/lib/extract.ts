// Browser-only file readers. Libraries are loaded on demand.
export type Extracted = { text: string; images: string[] };

async function pdfText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    pages.push(tc.items.map((it) => ("str" in it ? it.str : "")).join(" "));
  }
  return pages.join("\n\n");
}

async function docxText(file: File): Promise<string> {
  const mammoth = await import("mammoth");
  const r = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return r.value;
}

async function imageDataUrl(file: File, max = 1600): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export const ACCEPT = ".pdf,.docx,.txt,.md,image/png,image/jpeg,image/webp";

export async function extractFile(file: File): Promise<Extracted> {
  const name = file.name.toLowerCase();
  if (file.type.startsWith("image/")) return { text: "", images: [await imageDataUrl(file)] };
  if (name.endsWith(".pdf")) return { text: await pdfText(file), images: [] };
  if (name.endsWith(".docx")) return { text: await docxText(file), images: [] };
  if (name.endsWith(".txt") || name.endsWith(".md")) return { text: await file.text(), images: [] };
  throw new Error(`${file.name} isn't a supported file type.`);
}
