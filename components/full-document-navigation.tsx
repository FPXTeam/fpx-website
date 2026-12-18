"use client";

import { useEffect } from "react";

const documentPaths = new Set(["/", "/fpx-sourcing", "/make-a-request", "/beat-my-quote"]);

export function FullDocumentNavigation() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/$/, "") : url.pathname;
      if (!documentPaths.has(pathname)) return;
      if (pathname === window.location.pathname && url.search === window.location.search && url.hash === window.location.hash) return;
      event.preventDefault();
      event.stopPropagation();
      window.location.assign(`${pathname}${url.search}${url.hash}`);
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
