import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { MAX_CV_BYTES } from "./types";

export class ExtractError extends Error {
  constructor(
    message: string,
    readonly code: "size" | "type" | "scan" | "empty" | "parse",
  ) {
    super(message);
    this.name = "ExtractError";
  }
}

export async function extractUpload(fileName: string, mime: string, bytes: Uint8Array): Promise<string> {
  if (bytes.byteLength > MAX_CV_BYTES) {
    throw new ExtractError("That file is over 4.5 MB. Upload a smaller PDF or DOCX.", "size");
  }
  if (bytes.byteLength === 0) {
    throw new ExtractError("That file is empty.", "empty");
  }
  const name = fileName.toLowerCase();
  const isPdf = name.endsWith(".pdf") || mime === "application/pdf";
  const isDocx =
    name.endsWith(".docx") ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (name.endsWith(".doc")) {
    throw new ExtractError("Older .doc files are not supported. Save the CV as DOCX or PDF.", "type");
  }
  if (!isPdf && !isDocx) {
    throw new ExtractError("Upload a PDF or DOCX CV.", "type");
  }
  const text = isPdf ? await pdfText(bytes) : await docxText(bytes);
  if (text.trim().length < 40) {
    throw new ExtractError(
      isPdf
        ? "This PDF has no extractable text. It looks like a scan. Upload a DOCX or paste the CV text."
        : "No text could be read from that file. Paste the CV text instead.",
      "scan",
    );
  }
  return text;
}

async function pdfText(bytes: Uint8Array): Promise<string> {
  try {
    const pdf = await getDocumentProxy(bytes);
    try {
      const result = await extractText(pdf, { mergePages: true });
      const text = result.text;
      return Array.isArray(text) ? text.join("\n") : text;
    } finally {
      await pdf.loadingTask.destroy();
    }
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name === "PasswordException") {
      throw new ExtractError("That PDF is password-protected. Upload an unlocked copy or paste the text.", "parse");
    }
    throw new ExtractError("The PDF could not be read. Upload a DOCX or paste the CV text.", "parse");
  }
}

async function docxText(bytes: Uint8Array): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    return result.value;
  } catch {
    throw new ExtractError("The DOCX could not be read. Paste the CV text instead.", "parse");
  }
}
