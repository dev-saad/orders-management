"use client";

import { pdfBlob, type BuildPdfOptions } from "./pdf-blob";

export type DownloadPdfOptions = BuildPdfOptions & {
 filename?: string; // default: "document.pdf"
};

export async function downloadPDF(
 printIframe: HTMLIFrameElement,
 { filename = "document.pdf", ...buildOptions }: DownloadPdfOptions = {}
): Promise<void> {
 const blob = await pdfBlob(printIframe, buildOptions);
 const url = URL.createObjectURL(blob);
 try {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.click();
 } finally {
  // keep a small delay so the browser can start reading the blob
  setTimeout(() => URL.revokeObjectURL(url), 1500);
 }
}
