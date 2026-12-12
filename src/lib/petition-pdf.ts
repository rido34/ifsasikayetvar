import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

const FONT_URL = "https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSans/NotoSans-Regular.ttf";
export async function buildPetitionPdf(text: string): Promise<Uint8Array | null> {
  try {
    const response = await fetch(FONT_URL);
    if (!response.ok) return null;
    const fontBytes = new Uint8Array(await response.arrayBuffer());
    const pdf = await PDFDocument.create();
    pdf.registerFontkit(fontkit);
    const font = await pdf.embedFont(fontBytes, { subset: true });
    const pageSize: [number, number] = [595, 842];
    const margin = 50, fontSize = 10, lineHeight = 14;
    const maxWidth = pageSize[0] - margin * 2;
    let page = pdf.addPage(pageSize);
    let y = pageSize[1] - margin;
    const lines: string[] = [];
    for (const paragraph of text.replace(/\r/g, "").split("\n")) {
      if (!paragraph) { lines.push(""); continue; }
      let line = "";
      for (const word of paragraph.split(/\s+/)) {
        const candidate = line ? line + " " + word : word;
        if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) line = candidate;
        else { if (line) lines.push(line); line = word; }
      }
      if (line) lines.push(line);
    }
    for (const line of lines) {
      if (y < margin + lineHeight) { page = pdf.addPage(pageSize); y = pageSize[1] - margin; }
      if (line) page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0.08, 0.08, 0.08) });
      y -= lineHeight;
    }
    return await pdf.save();
  } catch (error) {
    console.error("[petition-pdf] PDF oluşturulamadı", error);
    return null;
  }
}
