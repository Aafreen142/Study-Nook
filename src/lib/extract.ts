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

async function slideText(file: File, onProgress: (percent: number) => void): Promise<string> {
  const { createWorker, OEM } = await import("tesseract.js");
  const worker = await createWorker("eng", OEM.LSTM_ONLY, {
    logger: ({ status, progress }) => {
      if (status === "recognizing text") onProgress(Math.round(progress * 100));
    },
    // Failed recognition rejects its promise; handle it at the upload boundary.
    errorHandler: () => {},
  });
  try {
    // Keep the original resolution so small slide text stays readable.
    const result = await worker.recognize(file);
    return result.data.text.trim();
  } finally {
    await worker.terminate();
  }
}

export const ACCEPT = ".pdf,.docx,.txt,.md,image/png,image/jpeg,image/webp";

export function materialText(materials: { name: string; text: string }[]): string {
  return materials.filter((m) => m.text.trim()).map((m) => `SOURCE: ${m.name}\n${m.text.trim()}`).join("\n\n---\n\n");
}

export async function extractFile(file: File, onProgress: (percent: number) => void = () => {}): Promise<Extracted> {
  const name = file.name.toLowerCase();
  if (file.type.startsWith("image/") || /\.(png|jpe?g|webp)$/.test(name)) {
    return { text: await slideText(file, onProgress), images: [] };
  }
  if (name.endsWith(".pdf")) return { text: await pdfText(file), images: [] };
  if (name.endsWith(".docx")) return { text: await docxText(file), images: [] };
  if (name.endsWith(".txt") || name.endsWith(".md")) return { text: await file.text(), images: [] };
  throw new Error(`${file.name} isn't a supported file type.`);
}
