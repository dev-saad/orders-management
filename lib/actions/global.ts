// import { RefObject } from "react";

// export function handlePrint(
//  ids: string[],
//  iframeRef: RefObject<HTMLIFrameElement | null>
// ) {
//  const iframe = iframeRef.current;
//  if (!ids.length || !iframe) return;

//  Object.assign(iframe.style, {
//   position: "fixed",
//   right: "0",
//   bottom: "0",
//   width: "0",
//   height: "0",
//   border: "0",
//   opacity: "0",
//   pointerEvents: "none",
//  } as Partial<CSSStyleDeclaration>);

//  const url =
//   ids.length > 1
//    ? `/user/orders/bulk-invoice?ids=${encodeURIComponent(
//       ids.join(",")
//      )}&print=1&_=${Date.now()}`
//    : `/user/orders/${ids[0]}/invoice?print=1&_=${Date.now()}`;

//  const cleanup = () => {
//   iframe.src = "about:blank";
//   window.removeEventListener("afterprint", cleanup);
//  };

//  iframe.addEventListener(
//   "load",
//   () => window.addEventListener("afterprint", cleanup, { once: true }),
//   { once: true }
//  );

//  iframe.src = url;
// }
