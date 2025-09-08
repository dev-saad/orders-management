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
 /** Canvas scale for quality */
 scale?: number; // default: Math.min(2, devicePixelRatio || 1.5)
 /**
  * Force per-section width (mm). If omitted, we auto use the printable width:
  * pageWidthMm - 2 * marginMm. DO NOT set above printable width.
  */
 forceSectionWidthMm?: number;
 /** Pixel overlap between page slices to avoid clipping text at the split */
 overlapPx?: number; // default: 6
 /**
  * Max slice height (px) for each PDF page image. Mobile viewers may crop giant images.
  * Keeping this ~2000–3200px is safer on iOS/Android.
  */
 maxSlicePx?: number; // default: 3000
 /**
  * Use JPEG for page images (smaller + safer on mobile). Recommended: true.
  */
 preferJpeg?: boolean; // default: true
};

const PX_PER_MM = 96 / 25.4;

const pageSizeMm = (format: PdfFormat) => {
 if (Array.isArray(format)) return { w: format[0], h: format[1] };
 switch (format) {
  case "letter":
   return { w: 215.9, h: 279.4 };
  case "legal":
   return { w: 215.9, h: 355.6 };
  case "a3":
   return { w: 297, h: 420 };
  case "a5":
   return { w: 148, h: 210 };
  case "a4":
  default:
   return { w: 210, h: 297 };
 }
};

export async function pdfBlob(
 printIframe: HTMLIFrameElement,
 {
  rootSelector = "#invoice-root",
  pageSelector = "section",
  format = "a4",
  orientation = "portrait",
  marginMm = 12,
  scale = Math.min(2, window.devicePixelRatio || 1.5),
  forceSectionWidthMm, // <- now optional, we auto-compute if missing
  overlapPx = 6,
  maxSlicePx = 3000, // <- mobile-safe default
  preferJpeg = true, // <- safer for mobile viewers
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

 // Compute printable width (mm)
 const { w: pageWmm, h: pageHmm } = pageSizeMm(format);
 const isPortrait = orientation === "portrait";
 const pageWidthMm = isPortrait ? pageWmm : pageHmm;
 const pageHeightMm = isPortrait ? pageHmm : pageWmm;
 const printableWidthMm = Math.max(1, pageWidthMm - marginMm * 2);
 const printableHeightMm = Math.max(1, pageHeightMm - marginMm * 2);

 // Use printable width if not provided (safest)
 const targetSectionWidthMm = forceSectionWidthMm ?? printableWidthMm;

 // Normalize each section width to printable width to avoid shrink/crop
 const cleanup: Array<() => void> = [];
 {
  const cssWidthPx = targetSectionWidthMm * PX_PER_MM;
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
 const maxW = pageW - marginMm * 2;

 // helper to add image (JPEG preferred for mobile)
 const addSlice = (slice: HTMLCanvasElement, isFirstPage: boolean) => {
  const renderW = maxW;
  const renderH = (slice.height / slice.width) * renderW;
  if (!isFirstPage) pdf.addPage();

  if (preferJpeg) {
   const jpeg = slice.toDataURL("image/jpeg", 0.92);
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
  } else {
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
    const jpeg = slice.toDataURL("image/jpeg", 0.92);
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
  // pxPerPage = printableHeightMm * (sectionWidthPx / printableWidthMm)
  const sectionWidthPx = swAll;
  const pxPerPageIdeal = Math.max(
   1,
   Math.floor((printableHeightMm * sectionWidthPx) / printableWidthMm)
  );
  const pxPerPage = Math.min(pxPerPageIdeal, maxSlicePx); // clamp for mobile safety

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
