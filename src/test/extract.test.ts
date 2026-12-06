import { beforeEach, describe, expect, it, vi } from "vitest";
import { extractFile, materialText } from "@/lib/extract";

const ocr = vi.hoisted(() => ({
  recognize: vi.fn(),
  terminate: vi.fn().mockResolvedValue({}),
  createWorker: vi.fn(),
}));

vi.mock("tesseract.js", () => ({ createWorker: ocr.createWorker, OEM: { LSTM_ONLY: 1 } }));

beforeEach(() => {
  vi.clearAllMocks();
  ocr.createWorker.mockResolvedValue({ recognize: ocr.recognize, terminate: ocr.terminate });
});

describe("slide-image extraction", () => {
  it("extracts text from each slide instead of passing images through", async () => {
    ocr.recognize.mockResolvedValueOnce({ data: { text: "  Governance sets policies.\n" } });
    ocr.recognize.mockResolvedValueOnce({ data: { text: "Stewardship maintains data quality." } });
    const first = new File(["slide"], "slide-1.png", { type: "image/png" });
    const second = new File(["slide"], "slide-2.jpg", { type: "image/jpeg" });
    expect(await extractFile(first)).toEqual({ text: "Governance sets policies.", images: [] });
    expect(await extractFile(second)).toEqual({ text: "Stewardship maintains data quality.", images: [] });
    expect(ocr.recognize).toHaveBeenNthCalledWith(1, first);
    expect(ocr.recognize).toHaveBeenNthCalledWith(2, second);
    expect(ocr.terminate).toHaveBeenCalledTimes(2);
  });

  it("releases the reader when an image cannot be read", async () => {
    ocr.recognize.mockRejectedValue(new Error("Unreadable image"));
    await expect(extractFile(new File(["bad"], "slide.webp", { type: "image/webp" }))).rejects.toThrow("Unreadable image");
    expect(ocr.terminate).toHaveBeenCalledTimes(1);
  });

  it("does not invent text for a blank slide", async () => {
    ocr.recognize.mockResolvedValue({ data: { text: " \n " } });
    expect(await extractFile(new File(["blank"], "blank.png", { type: "image/png" }))).toEqual({ text: "", images: [] });
  });

  it("includes each slide's text and filename in the material sent to flashcard generation", () => {
    expect(materialText([
      { name: "slide-1.png", text: "Governance sets policies." },
      { name: "slide-2.jpg", text: "Stewardship maintains data quality." },
      { name: "blank.png", text: " " },
    ])).toBe("SOURCE: slide-1.png\nGovernance sets policies.\n\n---\n\nSOURCE: slide-2.jpg\nStewardship maintains data quality.");
  });
});