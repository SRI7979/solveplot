"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import Image from "next/image";
import { BRAND } from "@/lib/brand";

function setCaptionVisibility(player: HTMLVideoElement | null, visible: boolean) {
  const track = player?.textTracks[0];
  if (track) track.mode = visible ? "showing" : "hidden";
}

/** One recording is selected per viewport. The poster and adjacent transcript
 * work without JS; no calculator or model is initialized by the hero. */
export function ProductFilm() {
  const host = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [captions, setCaptions] = useState(false);
  const userPaused = useRef(false);
  const reduced = useRef(false);
  useEffect(() => {
    const player = video.current;
    if (!player || !host.current) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = matchMedia("(max-width: 700px)");
    const update = () => {
      reduced.current = motion.matches;
      player.pause();
      player.poster = mobile.matches ? "/demo/regression-phone.webp" : "/demo/regression-desktop.webp";
      player.src = mobile.matches ? "/demo/regression-phone.webm" : "/demo/regression-desktop.webm";
      player.load();
    };
    update();
    const onMotion = () => { reduced.current = motion.matches; if (motion.matches) player.pause(); };
    mobile.addEventListener("change", update);
    motion.addEventListener("change", onMotion);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) player.pause();
      else if (!reduced.current && !userPaused.current && !player.ended) void player.play().catch(() => {});
    }, { threshold: .35 });
    observer.observe(host.current);
    const onVisibility = () => { if (document.hidden) player.pause(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => { observer.disconnect(); mobile.removeEventListener("change", update); motion.removeEventListener("change", onMotion); document.removeEventListener("visibilitychange", onVisibility); };
  }, []);
  function toggle() {
    if (!video.current) return;
    if (video.current.paused) { userPaused.current = false; void video.current.play().catch(() => setFailed(true)); }
    else { userPaused.current = true; video.current.pause(); }
  }
  return <figure className="product-film" ref={host} aria-label={`A 12-second guided example: drag a question into ${BRAND.name}, enter a table, fit a quadratic, and find f(10) = 143`}>
    <div className="film-media">
      <picture className="film-poster"><source media="(max-width: 700px)" srcSet="/demo/regression-phone.webp" /><Image src="/demo/regression-desktop.webp" alt="Quadratic regression of (1, 8), (2, 15), (4, 35): a = 1, b = 4, c = 3; a(10)² + b(10) + c = 143" width={1040} height={650} unoptimized priority /></picture>
      <video ref={video} muted loop playsInline preload="none" width={1040} height={650} style={failed ? { opacity: 0 } : undefined} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => setFailed(true)} aria-describedby="film-description">
        <track kind="captions" src="/demo/regression.vtt" srcLang="en" label="English" />
      </video>
      <noscript><style>{".film-controls button{display:none}"}</style><p>See the worked example below for the complete steps</p></noscript>
    </div>
    <figcaption className="film-controls">
      <span id="film-description">{failed ? "Playback unavailable · explore the example below" : "Guided example · 12 seconds"}</span>
      <div><button type="button" aria-label="Show demonstration captions" aria-pressed={captions} onClick={() => { setCaptionVisibility(video.current, !captions); setCaptions(!captions); }}>CC</button><button type="button" aria-label={playing ? "Pause demonstration" : "Play demonstration"} onClick={toggle}>{playing ? <Pause size={16} /> : <Play size={16} />}</button><button type="button" aria-label="Replay demonstration" onClick={() => { if (video.current) { video.current.currentTime = 0; userPaused.current = false; void video.current.play().catch(() => setFailed(true)); } }}><RotateCcw size={16} /></button></div>
    </figcaption>
  </figure>;
}
