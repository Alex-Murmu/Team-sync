import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const PDF_MIME = "application/pdf";
export const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/**
 * Both extractors are pure JavaScript, so parsing works offline and without
 * any paid document service. PDF.js runs in Node through unpdf.
 */
export async function extractTextFromFile(
  mimeType: string,
  bytes: Buffer
): Promise<string> {
  if (mimeType === PDF_MIME) {
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  }

  if (mimeType === DOCX_MIME) {
    const result = await mammoth.extractRawText({ buffer: bytes });
    return result.value;
  }

  throw new Error(`Unsupported resume type: ${mimeType}`);
}
