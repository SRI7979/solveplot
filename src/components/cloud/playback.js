import { useEffect, useRef, useState } from "react";

// CSS and recordings stop together when the demo scrolls out of view.
export function usePlayback(threshold = 0, paused = false) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    let visible = false;
    const update = () => setInView(visible && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
        update();
      },
      { threshold },
    );
    observer.observe(ref.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [threshold]);
  const playing = inView && !paused;
  useEffect(() => {
    ref.current.style.setProperty("--play", playing ? "running" : "paused");
  }, [playing]);
  return { ref, playing };
}
