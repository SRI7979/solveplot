import { useEffect, useRef } from "react";

const { PI, cos, sin } = Math;
const turn = 2 * PI;

// Redraw at device resolution. Only the plots that are on screen need frames.
function Plot({ draw, className, animated = true }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false,
      request,
      last = 0,
      elapsed = 0;
    const paint = () => draw(ctx, canvas.width, canvas.height, elapsed);
    function frame(now) {
      if (now - last >= 40) {
        elapsed += Math.min(now - last, 80) / 1000;
        last = now;
        paint();
      }
      request = requestAnimationFrame(frame);
    }
    function sync() {
      cancelAnimationFrame(request);
      if (!visible || document.hidden) return;
      const density = Math.min(devicePixelRatio, 2.5);
      const width = Math.round(canvas.clientWidth * density);
      const height = Math.round(canvas.clientHeight * density);
      if (!width || !height) return;
      if (width !== canvas.width || height !== canvas.height) {
        canvas.width = width;
        canvas.height = height;
      }
      paint();
      last = performance.now();
      if (animated && !media.matches) request = requestAnimationFrame(frame);
    }
    const resize = new ResizeObserver(sync);
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    view.observe(canvas);
    resize.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    media.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(request);
      view.disconnect();
      resize.disconnect();
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [draw, animated]);
  return <canvas aria-hidden="true" ref={ref} className={className} />;
}

function stroke(ctx, color, weight) {
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}
function line(ctx, x, y, x1, y1) {
  ctx.moveTo(x, y);
  ctx.lineTo(x1, y1);
}
function parabola(ctx, w, h) {
  const unit = Math.min(w, h) / 8;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(unit, -unit);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let n = -3; n <= 3; ++n) {
    line(ctx, -3.65, n, 3.65, n);
    line(ctx, n, -3.65, n, 3.65);
  }
  stroke(ctx, "#96d7ef", 0.095);
  ctx.beginPath();
  line(ctx, -3.75, 0, 3.75, 0);
  line(ctx, 0, -3.75, 0, 3.75);
  for (let n = -3; n <= 3; ++n) {
    line(ctx, n, -0.23, n, 0.23);
    line(ctx, -0.23, n, 0.23, n);
  }
  stroke(ctx, "#286693", 0.18);
  ctx.beginPath();
  for (let i = -60; i <= 60; ++i) {
    const x = i / 20;
    ctx.lineTo(x, 0.625 * x * x - 2.25);
  }
  stroke(ctx, "#0074cb", 0.44);
  ctx.restore();
}
export function GraphTile() {
  return <Plot draw={parabola} className="axis-plot" animated={false} />;
}

// Orthographic sections of a torus and a trefoil knot, in the same units on both axes.
function torus(ctx, w, h, time) {
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w * 0.55, h * 0.5);
  const unit = Math.min(h, w) * 0.445;
  ctx.scale(unit, unit);
  ctx.rotate(-0.59 + 0.115 * sin(0.67 * time));
  const a = 0.96 + 0.35 * sin(0.76 * time);
  for (let j = 0; j < 56; j++) {
    const t = (turn * j) / 56 + time * 0.11;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const u = (turn * i) / 60;
      const radius = 0.69 + 0.316 * cos(u);
      ctx.lineTo(radius * cos(t), radius * sin(t) * cos(a) + 0.316 * sin(u) * sin(a));
    }
    stroke(ctx, `rgba(209,251,255,${0.54 + 0.28 * sin(t)})`, 0.013);
  }
  ctx.restore();
}
// Sweep the same strand around three lobes. All positions are bounded by
// the radius, so the full shape fits even as it rotates on a narrow card.
function trefoil(ctx, w, h, time) {
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w * 0.54, h * 0.5);
  const unit = Math.min(h, w) * 0.45;
  ctx.scale(unit, unit);
  ctx.rotate(-0.4 + 0.23 * time);
  const twist = 0.52 * sin(0.64 * time);
  for (let j = 0; j < 38; j++) {
    const phase = (turn * j) / 38;
    const offset = 0.14 * cos(phase);
    const z = 0.17 * sin(phase);
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const t = (turn * i) / 200;
      const radius = 0.59 + 0.245 * cos(3 * t) + offset;
      const x = radius * cos(2 * t);
      const y = radius * sin(2 * t);
      const depth = 0.27 * sin(3 * t) + z;
      ctx.lineTo(x, y * cos(twist) - depth * sin(twist));
    }
    stroke(ctx, `rgba(255,222,255,${0.54 + 0.29 * sin(phase)})`, 0.012);
  }
  ctx.restore();
}
export function TestPlot({ number }) {
  return <Plot draw={number === 1 ? torus : trefoil} className="test-plot" />;
}

// The horizontal axis is the waterline. Each ridge is a sum of cosines
// with smaller, faster harmonics further away from the viewer.
function landscape(ctx, w, h, time) {
  ctx.save();
  const scale = h / 320;
  const width = w / scale;
  ctx.scale(scale, scale);
  const center = width / 2,
    water = 225;
  const gradient = (top, bottom, colors) => {
    const result = ctx.createLinearGradient(0, top, 0, bottom);
    colors.forEach(([stop, color]) => result.addColorStop(stop, color));
    return result;
  };
  const disk = (x, y, r, fill) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, turn);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  ctx.fillStyle = gradient(0, water, [
    [0, "#07080c"],
    [0.14, "#0e1125"],
    [0.46, "#373787"],
    [0.76, "#9e86fa"],
    [1, "#ffc9bc"],
  ]);
  ctx.fillRect(0, 0, width, 320);
  const glow = ctx.createRadialGradient(center, 215, 12, center, 215, 230);
  glow.addColorStop(0, "#ffbe8edd");
  glow.addColorStop(0.52, "#fa92b547");
  glow.addColorStop(1, "#d183ff00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, water);
  const grid = gradient(0, water, [
    [0, "#dae3ff00"],
    [0.55, "#dae3ff23"],
    [1, "#fcf8ff12"],
  ]);
  ctx.beginPath();
  for (let x = center % 28; x < width; x += 28) line(ctx, x, 0, x, water);
  for (let y = water - 28; y > 0; y -= 28) line(ctx, 0, y, width, y);
  stroke(ctx, grid, 0.7);

  for (let i = 0; i < width / 16; i++) {
    const x = width * ((i * 0.618034) % 1);
    const y = 24 + 127 * (0.5 + 0.5 * sin(3.53 * i + i * i));
    ctx.globalAlpha = (0.45 + 0.35 * cos(time * 1.6 + i)) * Math.min(1, (y - 24) / 38);
    disk(x, y, i % 6 === 0 ? 1.6 : 0.95, "white");
  }
  ctx.globalAlpha = 1;
  const sun = gradient(104, water, [
    [0, "#fffcdc"],
    [0.54, "#ffda9e"],
    [1, "#ff91ae"],
  ]);
  const sunY = 183 + 3 * cos(time * 0.65);
  disk(center, sunY, 65, sun);
  ctx.fillStyle = gradient(water, 320, [
    [0, "#ffb8bb"],
    [0.22, "#b6a7ff"],
    [0.55, "#5784e3"],
    [1, "#293781"],
  ]);
  ctx.fillRect(0, water, width, 95);
  for (let i = 1; i <= 50; i++) {
    const depth = i / 50;
    const y = water + depth * 95;
    const x = center + sin(23 * i + time * 0.8) * (5 + 31 * depth);
    const r = (1 - depth * 0.78) * (14 + 36 * (1 + cos(i * 4.19 + time * 1.27)));
    ctx.beginPath();
    line(ctx, x - r, y, x + r, y);
    stroke(ctx, i % 4 ? "#ffecd788" : "#f6f9ffcf", 0.65 + depth);
  }

  const ridge = (x, k) => {
    const u = x / width;
    const amplitude = [71, 108, 89, 62][k];
    const phase = [0.4, 1.6, -1.2, 2.8][k] + 0.12 * sin(0.54 * time + k);
    const f = u * turn;
    const rolling = 0.52 + 0.36 * cos(f * (2 + k * 0.35) + phase) + 0.12 * sin(5 * f - phase);
    const edge = 1 - Math.exp(-((u - 0.5) ** 2) * (k === 0 ? 66 : 27));
    return (
      water +
      4 * k -
      12 +
      Math.abs(2 * u - 1) * (-38 + k * 4) -
      amplitude * edge * (rolling + (0.1 * cos(9 * f + phase)) / (k + 1)) +
      28 * k * (1 - edge)
    );
  };
  const layers = [
    ["#c59aff", "#9265dc", "#ffdcff"],
    ["#7564ec", "#484eb9", "#b3baff"],
    ["#4269dc", "#232b7b", "#74dbfc"],
    ["#2444a6", "#131941", "#6b97ff"],
  ];
  layers.forEach(([top, base, shine], k) => {
    // Leave the lake between the two sides of the valley.
    const gap = k === 0 ? 0 : width * [0, 0.1, 0.19, 0.31][k];
    const ranges = gap
      ? [
          [0, center - gap],
          [center + gap, width],
        ]
      : [[0, width]];
    for (const [from, to] of ranges) {
      const baseY = water + [0, 12, 38, 95][k];
      const heightAt = (x) => {
        const blend = gap ? Math.min(1, Math.abs((from ? from : to) - x) / (width * 0.14)) : 1;
        return Math.min(baseY, baseY + (ridge(x, k) - baseY) * blend);
      };
      const path = new Path2D();
      for (let x = from; x < to; x += 1.5) path.lineTo(x, heightAt(x));
      path.lineTo(to, heightAt(to));
      const slope = new Path2D(path);
      slope.lineTo(to, baseY);
      slope.lineTo(from, baseY);
      slope.closePath();
      ctx.fillStyle = gradient(100, baseY, [
        [0, top],
        [1, base],
      ]);
      ctx.fill(slope);
      ctx.strokeStyle = shine;
      ctx.lineWidth = 1.2;
      ctx.stroke(path);
      if (k === 1 || k === 2) {
        const x = from + (to - from) * (0.45 + 0.29 * sin(time * 0.44 + (from ? 1.8 : 0) + k * 2.7));
        const y = heightAt(x);
        ctx.beginPath();
        ctx.setLineDash([3, 4]);
        line(ctx, x, y, x, baseY);
        stroke(ctx, "#ffffff91", 1);
        ctx.setLineDash([]);
        disk(x, y, 7, "#ffffff2b");
        disk(x, y, 3.3, "#f2faff");
      }
    }
  });
  ctx.beginPath();
  line(ctx, 0, water, width, water);
  for (let x = center % 14; x < width; x += 14) {
    const size = Math.abs(Math.round((x - center) / 14)) % 4 ? 2 : 4;
    line(ctx, x, water - size, x, water + size);
  }
  stroke(ctx, "#ffffff61", 0.95);
  ctx.restore();
}

export function Horizon() {
  return <Plot draw={landscape} className="horizon" />;
}
