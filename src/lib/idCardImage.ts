import JsBarcode from "jsbarcode";
import { TNJA_LOGO, TNJA_OFFICE } from "@/constants/brand";
import { compactId } from "@/lib/tnjaId";
import { SHOW_VALID_UNTIL } from "@/lib/validUntil";

/** What GET /auth/id-card returns for a user whose permanent ID has been issued. */
export interface IdCard {
  id: string;
  name: string;
  title: string;
  photo: string | null;
  validUntil: string | null;
  rows: { label: string; value: string }[];
  address: string;
}

// Standard ID card shape (85.6 × 54 mm) at print quality
export const ID_CARD_WIDTH = 1012;
export const ID_CARD_HEIGHT = 638;

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000/api";

/** Our own uploads are read from the API's address, so a photo saved under another address or http:// still loads. */
const photoUrl = (url: string) => {
  const path = url.match(/\/uploads\/.+$/)?.[0];
  // ?card: the page shows the same photo without CORS, and a cached copy of that cannot be drawn and saved.
  return path ? `${new URL(API_BASE, window.location.href).origin}${path}?card` : url;
};

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** Code 128 bars for a text, as a string of 1 (bar) and 0 (gap). */
const barcodeBars = (text: string) => {
  const result: { encodings?: { data: string }[] } = {};
  JsBarcode(result, text, { format: "CODE128" });
  return (result.encodings ?? []).map((part) => part.data).join("");
};

/** Sets up a card-sized canvas with the shared colours, text helpers and the orange header. */
async function startCard(canvas: HTMLCanvasElement, photoSrc: string | null) {
  const styles = getComputedStyle(document.documentElement);
  const colour = (name: string) => styles.getPropertyValue(name).trim();
  const orange = colour("--color-brand-orange");
  const dark = colour("--color-slate-900");
  const grey = colour("--color-slate-500");
  const tint = colour("--color-orange-50");
  const family = getComputedStyle(document.body).fontFamily;
  const font = (size: number, weight = 700) => `${weight} ${size}px ${family}`;

  const [logo, photo] = await Promise.all([
    loadImage(TNJA_LOGO),
    photoSrc ? loadImage(photoUrl(photoSrc)) : null,
    document.fonts.load(font(30)).catch(() => null),
    document.fonts.load(font(30, 400)).catch(() => null),
  ]);

  canvas.width = ID_CARD_WIDTH;
  canvas.height = ID_CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot draw the ID card");

  /** Writes one line, shrinking it and then cutting it short if it would not fit. */
  const write = (text: string, x: number, y: number, size: number, color: string, maxWidth: number, weight = 700) => {
    let s = size;
    ctx.fillStyle = color;
    ctx.font = font(s, weight);
    while (ctx.measureText(text).width > maxWidth && s > size * 0.65) ctx.font = font(--s, weight);
    let shown = text;
    while (ctx.measureText(shown).width > maxWidth && shown.length > 1) shown = `${shown.replace(/…$/, "").slice(0, -1)}…`;
    ctx.fillText(shown, x, y);
  };
  const panel = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  /** Splits a text into at most maxLines lines of the given width, in the largest size from size down that fits. */
  const wrap = (text: string, width: number, size: number, maxLines: number, weight = 700) => {
    const words = text.split(/\s+/);
    const split = () =>
      words.reduce<string[]>((lines, word) => {
        const next = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
        if (lines.length && ctx.measureText(next).width <= width) return [...lines.slice(0, -1), next];
        return [...lines, word];
      }, []);
    let s = size;
    ctx.font = font(s, weight);
    let lines = split();
    while (lines.length > maxLines && s > 14) {
      ctx.font = font(--s, weight);
      lines = split();
    }
    if (lines.length > maxLines) lines = [...lines.slice(0, maxLines - 1), lines.slice(maxLines - 1).join(" ")];
    return { lines, size: s };
  };

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, ID_CARD_WIDTH, ID_CARD_HEIGHT);

  // Header
  ctx.fillStyle = orange;
  ctx.fillRect(0, 0, ID_CARD_WIDTH, 112);
  panel(36, 8, 108, 96, 18, "#fff");
  if (logo) ctx.drawImage(logo, 43, 13, 94, 86);
  write("TAMIL NADU JUDO ASSOCIATION", 172, 58, 44, "#fff", 800);
  write("Reg. No. 329/2017", 172, 93, 25, "#fff", 800, 500);

  /** The dark strip along the bottom, with the website. */
  const footer = () => {
    ctx.fillStyle = dark;
    ctx.fillRect(0, 602, ID_CARD_WIDTH, 36);
    ctx.textAlign = "center";
    write(TNJA_OFFICE.website, ID_CARD_WIDTH / 2, 627, 21, "#fff", 400, 400);
    ctx.textAlign = "left";
  };

  return { ctx, write, panel, wrap, footer, photo, orange, dark, grey, tint };
}

/** Draws the front of the card. A photo that is missing or won't load is replaced by the person's initial. */
export async function drawIdCard(canvas: HTMLCanvasElement, card: IdCard) {
  const { ctx, write, panel, wrap, footer, photo, orange, dark, grey, tint } = await startCard(canvas, card.photo);

  // Photo, cropped to fill its box and keeping the head (top) in view
  const box = { x: 36, y: 130, w: 230, h: 270 };
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, 20);
  ctx.clip();
  ctx.fillStyle = tint;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  if (photo) {
    const scale = Math.max(box.w / photo.width, box.h / photo.height);
    const sw = box.w / scale;
    const sh = box.h / scale;
    ctx.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) * 0.2, sw, sh, box.x, box.y, box.w, box.h);
  } else {
    ctx.textAlign = "center";
    write(card.name.charAt(0).toUpperCase(), box.x + box.w / 2, box.y + 175, 120, orange, box.w);
  }
  ctx.restore();
  ctx.lineWidth = 4;
  ctx.strokeStyle = orange;
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, 20);
  ctx.stroke();

  // Player / Coach / ... under the photo
  panel(box.x, 414, box.w, 48, 24, orange);
  ctx.textAlign = "center";
  write(card.title, box.x + box.w / 2, 446, 24, "#fff", box.w - 28);
  ctx.textAlign = "left";

  // Details
  const left = 304;
  const width = ID_CARD_WIDTH - left - 36;
  write(card.name, left, 164, 40, dark, width);
  write(`ID: ${card.id}`, left, 206, 31, orange, width);
  card.rows.forEach((row, i) => {
    const y = 252 + i * 36;
    write(row.label, left, y, 23, grey, 190, 400);
    write(`:  ${row.value || "Not given"}`, left + 196, y, 25, dark, width - 196);
  });

  // Address: up to two lines, in the largest size that fits all of it (the pincode comes last)
  write("Permanent Address", left, 434, 23, grey, width, 400);
  const address = wrap(card.address || "Not given", width, 24, 2);
  address.lines.forEach((line, i) => write(line, left, 463 + i * 29, address.size, dark, width));

  // Barcode of the ID, for attendance scanners. Whole pixels per bar keep the edges sharp, and the white space beside it is part of the code.
  const code = compactId(card.id);
  const bars = barcodeBars(code);
  const barWidth = Math.max(2, Math.min(4, Math.floor(560 / bars.length)));
  const barcodeX = 56;
  ctx.fillStyle = "#000";
  [...bars].forEach((bar, i) => bar === "1" && ctx.fillRect(barcodeX + i * barWidth, 504, barWidth, 66));
  ctx.textAlign = "center";
  write(code, barcodeX + (bars.length * barWidth) / 2, 592, 21, dark, 400);
  if (SHOW_VALID_UNTIL && card.validUntil) {
    const until = new Date(card.validUntil).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
    ctx.textAlign = "right";
    write("Valid till", ID_CARD_WIDTH - 36, 536, 22, grey, 260, 400);
    write(until, ID_CARD_WIDTH - 36, 570, 28, dark, 260);
  }

  footer();
}

const CARD_RULES = [
  "This card is the property of the Tamil Nadu Judo Association.",
  "It is for the card holder only and cannot be transferred.",
  "Carry it to every TNJA event and tournament and show it when asked.",
  "Report a lost card to the TNJA office straight away.",
];

/** Draws the back of the card: whose card it is, the rules, where to return it, and space for the signature. */
export async function drawIdCardBack(canvas: HTMLCanvasElement, card: IdCard) {
  const { ctx, write, wrap, footer, orange, dark, grey } = await startCard(canvas, null);
  const left = 36;
  const right = ID_CARD_WIDTH - 36;
  const line = (y: number, x1 = left, x2 = right, color = grey, width = 1.5) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  };

  // Whose card it is, so the two sides can be matched
  write(card.name, left, 162, 32, dark, 600);
  ctx.textAlign = "right";
  write(`ID: ${card.id}`, right, 162, 30, orange, 340);
  ctx.textAlign = "left";
  line(184);

  write("Instructions", left, 224, 23, grey, 400, 400);
  CARD_RULES.forEach((rule, i) => {
    const y = 262 + i * 36;
    ctx.fillStyle = orange;
    ctx.beginPath();
    ctx.arc(left + 7, y - 8, 6, 0, Math.PI * 2);
    ctx.fill();
    write(rule, left + 26, y, 24, dark, right - left - 26, 400);
  });
  line(406);

  // If found
  const columnWidth = 560;
  write("If found, please return to", left, 444, 23, grey, columnWidth, 400);
  write("Tamil Nadu Judo Association", left, 476, 24, dark, columnWidth);
  const office = wrap(TNJA_OFFICE.address, columnWidth, 22, 2, 400);
  office.lines.forEach((text, i) => write(text, left, 506 + i * 27, office.size, dark, columnWidth, 400));
  write(`Phone: ${TNJA_OFFICE.phone}   Email: ${TNJA_OFFICE.email}`, left, 506 + office.lines.length * 27 + 4, 21, dark, columnWidth, 400);

  // Signed by hand on a printed card
  const signLeft = 680;
  line(548, signLeft, right, dark, 2);
  ctx.textAlign = "center";
  write("Authorised Signatory", (signLeft + right) / 2, 580, 22, grey, right - signLeft, 400);
  ctx.textAlign = "left";

  footer();
}
