import { categories, type Activity } from "./data";

export type Photo = { url: string; width: number; height: number };
export type PortfolioRecord = Activity & { photos: Photo[] };
export const categoryLabel = (record: Activity) => categories.find(c => c.id === record.category)?.label ?? record.category;
export const fields = (r: Activity) => [
  ["활동 내용", r.description], ["나의 역할", r.role], ["배운 점", r.learning],
  ["기억에 남는 순간", r.memorable], ["다음에 해볼 일", r.nextStep],
  ["태그", r.tags.map(tag => `#${tag}`).join(" ")],
].filter((field): field is [string, string] => Boolean(field[1]?.trim()));

export async function preparePhotos(files: File[]) {
  return Promise.all(files.map(async file => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
      throw new Error("10MB 이하의 JPG, PNG, WebP 사진을 선택해 주세요.");
    }
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("사진을 처리하지 못했어요.");
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return { url: canvas.toDataURL("image/jpeg", 0.84), width: canvas.width, height: canvas.height };
    } finally { bitmap.close(); }
  }));
}

function fit(photo: Photo, maxWidth: number, maxHeight: number) {
  const scale = Math.min(maxWidth / photo.width, maxHeight / photo.height);
  return { width: photo.width * scale, height: photo.height * scale };
}

export async function downloadWord(title: string, name: string, records: PortfolioRecord[]) {
  const { Document, HeadingLevel, ImageRun, Packer, Paragraph, TextRun } = await import("docx");
  const children = [
    new Paragraph({ text: title, heading: HeadingLevel.TITLE }),
    new Paragraph({ text: name, spacing: { after: 320 } }),
  ];
  for (const r of records) {
    children.push(new Paragraph({ text: r.title, heading: HeadingLevel.HEADING_1, keepNext: true }));
    children.push(new Paragraph({ text: `${r.date} / ${categoryLabel(r)}`, keepNext: Boolean(fields(r).length || r.photos.length) }));
    for (const [label, value] of fields(r)) {
      children.push(new Paragraph({ children: [new TextRun({ text: label, bold: true })], keepNext: true }));
      for (const line of value.split(/\r?\n/)) children.push(new Paragraph({ text: line, spacing: { after: 100 } }));
    }
    for (const photo of r.photos) {
      const bytes = Uint8Array.from(atob(photo.url.split(",")[1]), c => c.charCodeAt(0));
      children.push(new Paragraph({ children: [new ImageRun({ type: "jpg", data: bytes, transformation: fit(photo, 520, 360) })], spacing: { after: 120 } }));
    }
  }
  const doc = new Document({
    styles: { default: { document: { run: { font: "Malgun Gothic", size: 23 } } } },
    sections: [{ children }],
  });
  const url = URL.createObjectURL(await Packer.toBlob(doc));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${filename(title)}.docx`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function filename(title: string) { return title.replace(/[<>:"/\\|?*]/g, "_"); }

export async function downloadPowerPoint(title: string, name: string, records: PortfolioRecord[]) {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const ppt = new PptxGenJS();
  ppt.layout = "LAYOUT_WIDE";
  const cover = ppt.addSlide();
  cover.background = { color: "254839" };
  cover.addText(title, { x: .8, y: 2, w: 11.7, h: 2, fontFace: "Malgun Gothic", fontSize: 34, bold: true, color: "FFFFFF" });
  cover.addText(name, { x: .8, y: 4.3, w: 11.7, h: .6, fontFace: "Malgun Gothic", fontSize: 19, color: "F4C8A6" });
  for (const r of records) {
    const header = (suffix = "") => {
      const slide = ppt.addSlide();
      slide.background = { color: "F8F7F2" };
      slide.addText(`${r.date} / ${categoryLabel(r)}${suffix}`, { x: .65, y: .42, w: 12, h: .35, fontFace: "Malgun Gothic", fontSize: 14, color: "397C55" });
      slide.addText(r.title, { x: .65, y: .92, w: 12, h: 1.05, fontFace: "Malgun Gothic", fontSize: 23, bold: true, color: "193329", fit: "shrink" });
      return slide;
    };
    const content = fields(r).flatMap(([label, value]) => {
      const lines = value.split(/\r?\n/).flatMap(line => Array.from(line).reduce<string[]>((chunks, char, index) => {
        if (index % 42 === 0) chunks.push("");
        chunks[chunks.length - 1] += char;
        return chunks;
      }, []));
      return Array.from({ length: Math.max(1, Math.ceil(lines.length / 11)) }, (_, i) => ({
        label, text: lines.slice(i * 11, i * 11 + 11).join("\n"),
      }));
    });
    if (!content.length) header();
    content.forEach(({ label, text }, index) => {
      const slide = header(index ? " / 이어서" : "");
      slide.addText(label, { x: .65, y: 2.12, w: 12, h: .4, fontFace: "Malgun Gothic", fontSize: 16, bold: true, color: "397C55" });
      slide.addText(text, { x: .65, y: 2.65, w: 12, h: 4.35, fontFace: "Malgun Gothic", fontSize: 18, valign: "top", margin: 0 });
    });
    r.photos.forEach((photo, i) => {
      const slide = header(` / 사진 ${i + 1}`);
      const { width: w, height: h } = fit(photo, 11.9, 4.96);
      slide.addImage({ data: photo.url, x: (13.333 - w) / 2, y: 2.2 + (4.96 - h) / 2, w, h });
    });
  }
  await ppt.writeFile({ fileName: `${filename(title)}.pptx` });
}
