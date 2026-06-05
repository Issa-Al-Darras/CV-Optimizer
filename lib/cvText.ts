import mammoth from "mammoth";
import pdfParse from "pdf-parse";

export async function extractCvText(file: File | null, pastedCv: string) {
  if (!file || file.size === 0) return pastedCv;

  const buffer = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf")) {
    const parsed = await pdfParse(buffer);
    return parsed.text;
  }

  if (name.endsWith(".docx")) {
    const parsed = await mammoth.extractRawText({ buffer });
    return parsed.value;
  }

  return buffer.toString("utf8");
}
