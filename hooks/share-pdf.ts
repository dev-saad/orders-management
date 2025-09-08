"use client";

import { pdfBlob, type BuildPdfOptions } from "./pdf-blob";

export type SharePdfOptions = BuildPdfOptions & {
 filename?: string; // default: "Invoice.pdf"
 shareTitle?: string; // title in native share sheet
 shareText?: string; // message body (WhatsApp caption, etc.)
 /** If Web Share with files not supported, open in a new tab instead of downloading */
 fallbackOpenInNewTab?: boolean; // default: true
};

export async function sharePdf(
 printIframe: HTMLIFrameElement,
 {
  filename = "Invoice.pdf",
  shareTitle = "Invoice",
  shareText,
  fallbackOpenInNewTab = true,
  ...buildOptions
 }: SharePdfOptions = {}
): Promise<void> {
 const blob = await pdfBlob(printIframe, buildOptions);
 const file = new File([blob], filename, { type: "application/pdf" });

 const canShareFiles =
  typeof navigator !== "undefined" &&
  typeof navigator.canShare === "function" &&
  navigator.canShare?.({ files: [file] });

 if (canShareFiles) {
  await navigator.share({
   files: [file],
   title: shareTitle,
   text: shareText,
  });
  return;
 }

 if (fallbackOpenInNewTab) {
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return;
 }

 const a = document.createElement("a");
 a.href = URL.createObjectURL(blob);
 a.download = filename;
 a.click();
 setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
