"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { clouds } from "./sky-settings.js";

// The non-WebGL cloud fallback takes 12 seconds per pass at the original 0.65 speed.
const cloudDriftSeconds = 12 * 0.65;

// A fixed-size canvas keeps the sky in place during live window resizing.
const vertex = `
  attribute vec2 position;
  varying vec2 screen;
  void main() {
    screen = vec2(.5 + position.x * .5, .5 - position.y * .5);
    gl_Position = vec4(position, 0., 1.);
  }
`;
const cloudShader = `
  precision highp float;
  varying vec2 screen;
  uniform sampler2D sky;
  uniform vec2 crop;
  uniform float t;
  uniform float compact;
  uniform float density;
  uniform sampler2D noiseMap;

  float noise(vec2 p) {
    vec2 f=fract(p);
    return texture2D(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
  }

  float billows(vec2 p) {
    mat2 spin=mat2(1.65,1.21,-1.21,1.65);
    float v=0.;
    float weight=.57;
    for (int i=0;i<4;i++) {
      v+=weight*noise(p);
      p=spin*p+vec2(31.,19.);
      weight*=.46;
    }
    return v;
  }
  void main() {
    vec2 uv=(screen-.5)*crop;
    vec2 p=uv*vec2(4.9,3.8);
    float time=t*(.32+.16*compact);
    vec2 wind=vec2(time,-.25*time);
    vec2 flow=vec2(billows(p*.63-wind*.53),billows(p*.83+wind*.42))-.5;
    float mist=billows(p-wind+1.4*flow);
    float cloud=billows(p*1.56-.67*wind+flow+mist*.75);
    float feather=.02*compact;
    float light=smoothstep(.24-feather,.78+feather,.42*mist+.58*cloud);
    float warmth=smoothstep(.18,.79,mist+.12*sin(p.x+time));
    vec3 purple=mix(vec3(.29,.16,.73),vec3(.74,.55,1.),light);
    vec3 blue=mix(vec3(.16,.33,.86),vec3(.63,.91,1.),light);
    vec3 hue=mix(blue,purple,warmth);
    hue+=vec3(.22,.17,.13)*smoothstep(.56,.78,cloud);

    // A stationary sky shows through the gaps between the moving clouds.
    vec3 skyColor=texture2D(sky,uv+vec2(.5)).rgb;
    vec3 clear=mix(skyColor,vec3(.38,.35,.91),.28+.25*compact);
    float coverage=smoothstep(.52-.37*density,.88-.31*density,mist);
    float opacity=(.12+.86*density)*(.4+.6*coverage);
    vec3 color=mix(clear,hue,opacity*(1.+.12*compact));
    float height=screen.y+.16*flow.y;
    color=mix(color,vec3(.83,.93,1.),(.74-.37*compact)*(1.-smoothstep(.015,.32,height)));
    color=mix(color,vec3(.028,.028,.2),(.77-.47*compact)*smoothstep(.58,1.,height));
    gl_FragColor=vec4(color,1.);
  }
`;

// A repeatable, seamless source for the cloud octaves. A texture lookup avoids
// running a pseudo-random function per corner per octave on every frame.
function makeNoise() {
  const pixels = new Uint8Array(256 * 256);
  let seed = 412;
  for (let i = 0; i < pixels.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels[i] = seed >>> 24;
  }
  return pixels;
}
const noiseMap = makeNoise();

function makeRenderer(canvas, img, compact, density) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, cloudShader],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  const noise = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, noise);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, noiseMap);
  gl.uniform1i(gl.getUniformLocation(program, "noiseMap"), 1);
  gl.uniform1f(gl.getUniformLocation(program, "compact"), compact ? 1 : 0);
  gl.uniform1f(gl.getUniformLocation(program, "density"), density);
  const crop = gl.getUniformLocation(program, "crop");
  const time = gl.getUniformLocation(program, "t");
  return {
    resize(w, h) {
      if (!w || !h) return;
      const ratio = (w * img.naturalHeight) / (h * img.naturalWidth);
      gl.uniform2f(crop, Math.min(1, ratio), Math.min(1, 1 / ratio));
    },
    draw(t) {
      gl.uniform1f(time, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteTexture(texture);
      gl.deleteTexture(noise);
      gl.deleteProgram(program);
    },
  };
}

export function Sky({ paused, compact = false, tint = undefined }) {
  const { speed, density } = compact ? clouds.demos : clouds.hero;
  const photo = useRef(null);
  const surface = useRef(null);
  const onPlayback = useRef(null);
  useEffect(() => {
    const canvas = surface.current;
    const image = photo.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let renderer,
      frame,
      last = 0,
      seconds = 0,
      visible = false,
      lost = false;

    let frozen = false;
    const isStill = () => frozen || speed === 0 || reduced.matches;
    const tick = (now) => {
      if (now - last >= 32) {
        seconds += (speed * Math.min(64, now - last)) / 1000;
        last = now;
        renderer.draw(seconds);
      }
      frame = requestAnimationFrame(tick);
    };
    const pause = () => {
      cancelAnimationFrame(frame);
      if (lost) canvas.classList.remove("ready");
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (lost || !visible || document.hidden || !image.naturalWidth) {
        pause();
        return;
      }
      renderer ??= makeRenderer(canvas, image, compact, density);
      if (!renderer) return;
      renderer.resize(canvas.clientWidth, canvas.clientHeight);
      renderer.draw(seconds);
      canvas.classList.add("ready");
      last = performance.now();
      if (!isStill()) frame = requestAnimationFrame(tick);
    };
    onPlayback.current = (value) => {
      frozen = value;
      sync();
    };

    // The sky is soft. Keep a fixed texture-sized drawing surface and change only
    // the crop during live resize. Setting canvas.width or height clears WebGL.
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      renderer?.resize(width, height);
      if (isStill() && visible) renderer?.draw(seconds);
    });
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const onLost = (event) => {
      event.preventDefault();
      lost = true;
      renderer = undefined;
      pause();
    };
    const onRestored = () => {
      lost = false;
      sync();
    };
    viewport.observe(canvas);
    resize.observe(canvas);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    image.addEventListener("load", sync);
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      pause();
      onPlayback.current = null;
      viewport.disconnect();
      resize.disconnect();
      renderer?.dispose();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      image.removeEventListener("load", sync);
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, [compact, speed, density]);
  useEffect(() => {
    onPlayback.current?.(paused);
  }, [paused, compact, speed, density]);
  return (
    <span
      data-sky="clouds"
      className={paused || !speed ? "sky paused" : "sky"}
      aria-hidden="true"
      style={tint ? { filter: `hue-rotate(${tint})` } : undefined}
    >
      <Image
        unoptimized
        width={1920}
        height={1080}
        loading="eager"
        ref={photo}
        alt=""
        src="/images/cloud/sky.webp"
        fetchPriority={compact ? "low" : "high"}
        style={speed ? { animationDuration: `${cloudDriftSeconds / speed}s` } : undefined}
      />
      <canvas ref={surface} width={compact ? 640 : 1152} height={compact ? 512 : 832} />
    </span>
  );
}
