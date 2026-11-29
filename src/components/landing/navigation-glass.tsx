"use client";

import { useEffect, useId, useRef } from "react";

/** Refract the page behind the capsule, never its links or the Resources menu. */
export function NavigationGlass() {
  const id = `nav-glass-${useId().replace(/:/g, "")}`;
  const surface = useRef<HTMLSpanElement>(null);
  const image = useRef<SVGFEImageElement>(null);

  useEffect(() => {
    const glass = surface.current;
    const map = image.current;
    if (!glass || !map) return;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return;
    let previousSize = "";

    const update = () => {
      const width = Math.ceil(glass.clientWidth);
      const height = Math.ceil(glass.clientHeight);
      const size = `${width}:${height}`;
      if (!width || !height || size === previousSize) return;
      previousSize = size;
      canvas.width = width;
      canvas.height = height;
      const pixels = context.createImageData(width, height);
      const radius = height / 2;
      const rim = Math.min(14, radius);

      // A smooth capsule normal map bends the backdrop at the curved edge.
      // Its flat center stays neutral; there is no noise or simulated blur.
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const dx = x + .5 - Math.max(radius, Math.min(width - radius, x + .5));
          const dy = y + .5 - radius;
          const distance = Math.hypot(dx, dy);
          const depth = radius - distance;
          const bend = depth > 0 && depth < rim ? Math.sin(Math.PI * depth / rim) ** .75 : 0;
          const offset = (y * width + x) * 4;
          pixels.data[offset] = 128 - (distance ? dx / distance : 0) * bend * 127;
          pixels.data[offset + 1] = 128 - (distance ? dy / distance : 0) * bend * 127;
          pixels.data[offset + 2] = 128;
          pixels.data[offset + 3] = 255;
        }
      }
      context.putImageData(pixels, 0, 0);
      map.setAttribute("href", canvas.toDataURL());
      glass.style.backdropFilter = `url("#${id}") saturate(1.18)`;
    };
    // The map only changes with the capsule's size, not on every animation frame.
    const observer = new ResizeObserver(update);
    observer.observe(glass);
    update();
    return () => observer.disconnect();
  }, [id]);

  return <>
    <svg className="nav-glass-filter" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage ref={image} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="lens" />
          <feDisplacementMap in="SourceGraphic" in2="lens" scale="20" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
    <span ref={surface} className="nav-refractive-glass" aria-hidden="true" />
  </>;
}
