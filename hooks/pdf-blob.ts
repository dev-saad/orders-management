"use client";

import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

type PdfFormat = "a4" | "letter" | "legal" | "a3" | "a5" | [number, number];

export type BuildPdfOptions = {
 /** Root element (print container) */
 rootSelector?: string; // default: "#invoice-root"
 /** Each match becomes 1..N PDF pages depending on height */
 pageSelector?: string; // default: "section"
 /** PDF page format/orientation/margins (match your @page) */
 format?: PdfFormat; // default: "a4"
 orientation?: "portrait" | "landscape"; // default: "portrait"
 marginMm?: number; // default: 12 (matches your CSS)
 /** Canvas scale for quality (2 is usually enough) */
 scale?: number; // default: Math.min(2, devicePixelRatio || 1.5)
 /** Force per-section width (mm) to avoid shrink, e.g. 186 for A4-12mm*2 */
 forceSectionWidthMm?: number; // default: 186
 /** Pixel overlap between page slices to avoid clipping text at the split */
 overlapPx?: number; // default: 6
};

const PX_PER_MM = 96 / 25.4;

export async function pdfBlob(
 printIframe: HTMLIFrameElement,
 {
  rootSelector = "#invoice-root",
  pageSelector = "section",
  format = "a4",
  orientation = "portrait",
  marginMm = 12,
  scale = Math.min(2, window.devicePixelRatio || 1.5),
  forceSectionWidthMm = 186, // 210 - 2*12
  overlapPx = 6,
 }: BuildPdfOptions = {}
): Promise<Blob> {
 const doc = printIframe.contentDocument;
 const win = doc?.defaultView ?? null;
 if (!doc || !win) throw new Error("No iframe document/view");

 // Wait for fonts/images inside the iframe
 await doc.fonts?.ready?.catch(() => {});
 const imgs = Array.from(doc.images ?? []);
 await Promise.all(
  imgs.map(
   (img) =>
    new Promise<void>((res) => {
     if (img.complete && img.naturalWidth > 0) return res();
     img.addEventListener("load", () => res(), { once: true });
     img.addEventListener("error", () => res(), { once: true });
    })
  )
 );

 const root = doc.querySelector<HTMLElement>(rootSelector);
 if (!root) throw new Error(`Root not found: ${rootSelector}`);

 // Normalize each section width to printable width to avoid global scale-down
 const cleanup: Array<() => void> = [];
 if (forceSectionWidthMm) {
  const cssWidthPx = forceSectionWidthMm * PX_PER_MM;
  root.querySelectorAll<HTMLElement>(pageSelector).forEach((el) => {
   const prev = el.getAttribute("style");
   el.style.width = `${cssWidthPx}px`;
   cleanup.push(() => {
    if (prev === null) el.removeAttribute("style");
    else el.setAttribute("style", prev);
   });
  });
 }

 // Render full root once
 const fullCanvas = await html2canvas(root, {
  backgroundColor: "#ffffff",
  scale,
  useCORS: true,
  logging: false,
  removeContainer: true,
 });

 // Prepare PDF
 const pdf = new jsPDF({ unit: "mm", format, orientation, compress: true });
 const pageW = pdf.internal.pageSize.getWidth();
 const pageH = pdf.internal.pageSize.getHeight();
 const maxW = pageW - marginMm * 2;
 const maxH = pageH - marginMm * 2;

 const addSlice = (slice: HTMLCanvasElement, isFirstPage: boolean) => {
  const renderW = maxW;
  const renderH = (slice.height / slice.width) * renderW;
  if (!isFirstPage) pdf.addPage();

  try {
   pdf.addImage(
    slice,
    "PNG",
    marginMm,
    marginMm,
    renderW,
    renderH,
    undefined,
    "FAST"
   );
  } catch {
   const jpeg = slice.toDataURL("image/jpeg", 1.0);
   pdf.addImage(
    jpeg,
    "JPEG",
    marginMm,
    marginMm,
    renderW,
    renderH,
    undefined,
    "FAST"
   );
  }
 };

 // Crop pages
 const rootRect = root.getBoundingClientRect();
 const sections = root.querySelectorAll<HTMLElement>(pageSelector);
 const nodes: HTMLElement[] = sections.length ? Array.from(sections) : [root];

 let isFirstPage = true;

 for (let s = 0; s < nodes.length; s++) {
  const el = nodes[s];
  const r = el.getBoundingClientRect();

  const sxAll = (r.left - rootRect.left) * scale;
  const syAll = (r.top - rootRect.top) * scale;
  const swAll = r.width * scale;
  const shAll = r.height * scale;

  // Pixel height that fits one PDF page when fitting to width:
  // pxPerPage = maxH(mm) * (sectionWidth(px) / maxW(mm))
  const pxPerPage = Math.max(1, Math.floor((maxH * swAll) / maxW));

  for (let y = 0; y < shAll; y += pxPerPage) {
   const yStart = Math.max(0, y - (y > 0 ? overlapPx : 0));
   const sliceHeight = Math.min(
    pxPerPage + (y > 0 ? overlapPx : 0),
    shAll - yStart
   );

   const slice = document.createElement("canvas");
   slice.width = Math.max(1, Math.floor(swAll));
   slice.height = Math.max(1, Math.floor(sliceHeight));
   const ctx = slice.getContext("2d");
   if (!ctx) continue;

   ctx.drawImage(
    fullCanvas,
    Math.floor(sxAll),
    Math.floor(syAll + yStart),
    Math.floor(swAll),
    Math.floor(sliceHeight),
    0,
    0,
    slice.width,
    slice.height
   );

   addSlice(slice, isFirstPage);
   isFirstPage = false;
  }
 }

 cleanup.forEach((fn) => fn());

 // Return blob (no download)
 const blob = pdf.output("blob") as Blob;
 return blob;
}
