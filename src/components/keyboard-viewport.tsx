"use client";

import { useEffect } from "react";

export default function KeyboardViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const style = document.documentElement.style;
    function update() {
      const typing = document.activeElement?.matches("textarea,input,[contenteditable=true]");
      if (viewport && typing && viewport.scale === 1 && innerHeight - viewport.height > 100) {
        style.setProperty("--workspace-height", viewport.height + "px");
      } else {
        style.removeProperty("--workspace-height");
      }
    }
    viewport.addEventListener("resize", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      viewport.removeEventListener("resize", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
      style.removeProperty("--workspace-height");
    };
  }, []);
  return null;
}
