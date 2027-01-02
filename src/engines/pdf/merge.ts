import { EncryptedPDFError, PDFDocument } from "pdf-lib";
import { throwIfAborted, ToolError, type EngineContext } from "../types";

export interface PdfSource {
  name: string;
  bytes: Uint8Array | ArrayBuffer;
}

export interface MergeResult {
  bytes: Uint8Array;
  pageCount: number;
}

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46]; // %PDF

export function looksLikePdf(bytes: Uint8Array): boolean {
  // The header may follow a few junk bytes; readers accept it within the first 1024 bytes.
  const head = bytes.subarray(0, 1024);
  outer: for (let i = 0; i <= head.length - 4; i++) {
    for (let j = 0; j < 4; j++) if (head[i + j] !== PDF_MAGIC[j]) continue outer;
    return true;
  }
  return false;
}

export async function mergePdfs(sources: PdfSource[], ctx: EngineContext = {}): Promise<MergeResult> {
  if (sources.length < 2) throw new ToolError("Add at least two PDF files to merge");
  const out = await PDFDocument.create();
  out.setProducer("DailyUse");
  out.setCreator("DailyUse Merge PDF");

  for (let i = 0; i < sources.length; i++) {
    throwIfAborted(ctx.signal);
    const { name, bytes } = sources[i];
    const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (!looksLikePdf(data)) throw new ToolError(`"${name}" is not a PDF file`);
    ctx.onProgress?.(i / sources.length, `Reading ${name}`);
    let doc: PDFDocument;
    try {
      doc = await PDFDocument.load(data, { updateMetadata: false });
    } catch (e) {
      if (e instanceof EncryptedPDFError) {
        throw new ToolError(`"${name}" is password-protected`, "Remove the password first, then merge.");
      }
      throw new ToolError(`"${name}" could not be read`, "The file may be damaged. Try re-saving it from a PDF viewer.");
    }
    const pages = await out.copyPages(doc, doc.getPageIndices());
    for (const p of pages) out.addPage(p);
  }

  throwIfAborted(ctx.signal);
  ctx.onProgress?.(0.95, "Saving");
  const bytes = await out.save();
  ctx.onProgress?.(1);
  return { bytes, pageCount: out.getPageCount() };
}
