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
      player.poster = mobile.matches ? "/demo/intersection-phone.webp" : "/demo/intersection-desktop.webp";
      player.src = mobile.matches ? "/demo/intersection-phone.webm" : "/demo/intersection-desktop.webm";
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
  return <figure className="product-film" ref={host} aria-label="An 18-second recorded example of graphing two equations and explaining their intersection">
    <div className="film-top"><span>Inside {BRAND.name}</span><span>Recorded example · 18 seconds</span></div>
    <div className="film-media">
      <picture className="film-poster"><source media="(max-width: 700px)" srcSet="/demo/intersection-phone.webp" /><Image src="/demo/intersection-desktop.webp" alt="Example: graph both equations and read the intersection (7, 22); the requested x-coordinate is 7" width={960} height={600} unoptimized priority /></picture>
      <video ref={video} muted playsInline preload="none" width={960} height={600} style={failed ? { opacity: 0 } : undefined} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => setFailed(true)} aria-describedby="film-description">
        <track kind="captions" src="/demo/intersection.vtt" srcLang="en" label="English" />
      </video>
      <noscript><style>{".film-controls button{display:none}"}</style><p>See the worked example below for the complete steps</p></noscript>
    </div>
    <figcaption className="film-controls">
      <span id="film-description">{failed ? "Playback unavailable · explore the example below" : "Graph → read the point → understand why"}</span>
      <div><button type="button" aria-label="Show demonstration captions" aria-pressed={captions} onClick={() => { setCaptionVisibility(video.current, !captions); setCaptions(!captions); }}>CC</button><button type="button" aria-label={playing ? "Pause demonstration" : "Play demonstration"} onClick={toggle}>{playing ? <Pause size={16} /> : <Play size={16} />}</button><button type="button" aria-label="Replay demonstration" onClick={() => { if (video.current) { video.current.currentTime = 0; userPaused.current = false; void video.current.play().catch(() => setFailed(true)); } }}><RotateCcw size={16} /></button></div>
    </figcaption>
  </figure>;
}
