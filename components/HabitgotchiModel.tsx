"use client";

import { useEffect, useRef, useState } from "react";

// The parts from 2_star_case.3mf on a build plate, like in the slicer. Drag to spin.
// print-model.bin: vertex count, index count, positions (0.005 mm steps), normals, triangles.
const MODEL = "/habitgotchi/print-model.bin";
const POSTER = "/habitgotchi/print-model.webp";

const VERTEX = `attribute vec3 p;attribute vec3 n;uniform mat4 m;uniform vec3 s;varying vec3 w;varying vec3 v;
void main(){w=p*s;v=n;gl_Position=m*vec4(w,1.);}`;
const FRAGMENT = `precision highp float;varying vec3 w;varying vec3 v;uniform vec3 eye;uniform float plate;
float grid(float d,float t){vec2 g=abs(fract(w.xy/d+.5)-.5)*d;return 1.-smoothstep(t*.5,t,min(g.x,g.y));}
void main(){vec3 c;
if(plate>.5){c=vec3(.235,.243,.255);c=mix(c,vec3(.36,.37,.385),grid(10.,.45)*.75);c=mix(c,vec3(.50,.51,.53),grid(50.,.7)*.8);}
else{vec3 n=normalize(v);vec3 e=normalize(eye-w);vec3 l=normalize(e+vec3(0.,0.,.9)+cross(e,vec3(0.,0.,1.))*-.6);
float d=max(dot(n,l),0.);float r=pow(max(dot(n,normalize(l+e)),0.),40.);c=vec3(.80,.805,.815)*(.36+.18*n.z+.52*d)+r*.10;}
gl_FragColor=vec4(c,1.);}`;

type Vec = [number, number, number];
const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec): Vec => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const TARGET: Vec = [117, 116, 4];

function camera(turn: number, tilt: number, wide: number) {
  const far = wide > 1.35 ? 325 : 325 * (1.35 / wide) ** 0.75;
  const eye: Vec = [
    TARGET[0] + far * Math.cos(tilt) * Math.sin(turn),
    TARGET[1] - far * Math.cos(tilt) * Math.cos(turn),
    TARGET[2] + far * Math.sin(tilt),
  ];
  const z = unit(minus(eye, TARGET));
  const x = unit(cross([0, 0, 1], z));
  const y = cross(z, x);
  const f = 1 / Math.tan((34 * Math.PI) / 360);
  const [a, b] = [10, 2000];
  const view = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
  const lens = [f / wide, 0, 0, 0, 0, f, 0, 0, 0, 0, (a + b) / (a - b), -1, 0, 0, (2 * a * b) / (a - b), 0];
  const m = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) m[c * 4 + r] += lens[k * 4 + r] * view[c * 4 + k];
  return { eye, m };
}

function prepare(gl: WebGLRenderingContext, file: ArrayBuffer) {
  const program = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.bindAttribLocation(program, 1, "n");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("3D view failed to start");
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);

  const [points, corners] = new Uint32Array(file, 0, 2);
  const buffer = (data: ArrayBufferView, kind: number = gl.ARRAY_BUFFER) => {
    const b = gl.createBuffer();
    gl.bindBuffer(kind, b);
    gl.bufferData(kind, data as BufferSource, gl.STATIC_DRAW);
    return b;
  };
  const normalsAt = 8 + points * 6 + (points % 2 ? 2 : 0);
  const places = buffer(new Uint16Array(file, 8, points * 3));
  const normals = buffer(new Int8Array(file, normalsAt, points * 4));
  buffer(new Uint16Array(file, normalsAt + points * 4, corners), gl.ELEMENT_ARRAY_BUFFER);
  const plate = buffer(new Float32Array([0, 0, -0.05, 256, 0, -0.05, 0, 256, -0.05, 256, 256, -0.05]));
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [m, s, eyeAt, isPlate] = ["m", "s", "eye", "plate"].map(at);

  return (turn: number, tilt: number) => {
    const { width, height } = gl.canvas;
    const { eye, m: matrix } = camera(turn, tilt, width / height);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(m, false, matrix);
    gl.uniform3fv(eyeAt, eye);
    gl.bindBuffer(gl.ARRAY_BUFFER, places);
    gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, normals);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.BYTE, true, 4, 0);
    gl.uniform3f(s, 0.005, 0.005, 0.005);
    gl.uniform1f(isPlate, 0);
    gl.drawElements(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0);
    gl.disableVertexAttribArray(1);
    gl.bindBuffer(gl.ARRAY_BUFFER, plate);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.uniform3f(s, 1, 1, 1);
    gl.uniform1f(isPlate, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

export default function HabitgotchiModel() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "broken">("loading");

  useEffect(() => {
    const el = canvas.current;
    const gl = el?.getContext("webgl", { antialias: true, alpha: true });
    if (!el || !gl) {
      setState("broken");
      return;
    }
    let gone = false;
    let frame = 0;
    let last = 0;
    let seen = false;
    let turn = -0.35;
    let tilt = 0.72;
    let push = 0; // keeps spinning a little after you let go
    let mine = window.matchMedia("(prefers-reduced-motion: reduce)").matches; // true once you've touched it
    let held: { id: number; x: number; y: number } | null = null;
    let draw: ((turn: number, tilt: number) => void) | null = null;

    const paint = (t: number) => {
      frame = 0;
      if (gone || !draw) return;
      const seconds = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (!mine) turn += 0.35 * seconds;
      else if (!held) {
        turn += push * seconds;
        push *= Math.exp(-4 * seconds);
      }
      const sharp = Math.min(2, window.devicePixelRatio || 1);
      const [w, h] = [Math.round(el.clientWidth * sharp), Math.round(el.clientHeight * sharp)];
      if (el.width !== w || el.height !== h) [el.width, el.height] = [w, h];
      draw(turn, tilt);
      if (seen && (!mine || Math.abs(push) > 0.02)) ask();
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const down = (e: PointerEvent) => {
      mine = true;
      push = 0;
      held = { id: e.pointerId, x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const dx = e.clientX - held.x;
      turn -= dx * 0.009;
      push = -dx * 0.009 * 40;
      tilt = Math.min(1.5, Math.max(0.12, tilt + (e.clientY - held.y) * 0.007));
      held = { id: e.pointerId, x: e.clientX, y: e.clientY };
      ask();
    };
    const up = () => {
      held = null;
      ask();
    };
    const key = (e: KeyboardEvent) => {
      const step = { ArrowLeft: [0.2, 0], ArrowRight: [-0.2, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
      if (!step) return;
      e.preventDefault();
      mine = true;
      turn += step[0];
      tilt = Math.min(1.5, Math.max(0.12, tilt + step[1]));
      ask();
    };
    const watch = new IntersectionObserver(([x]) => {
      seen = x.isIntersecting;
      if (seen) ask();
    });
    const resize = new ResizeObserver(ask);

    fetch(MODEL)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((file) => {
        if (gone) return;
        draw = prepare(gl, file);
        setState("ready");
        ask();
      })
      .catch(() => !gone && setState("broken"));

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("keydown", key);
    watch.observe(el);
    resize.observe(el);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      resize.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("keydown", key);
    };
  }, []);

  return (
    <figure className="relative border-3d bg-[#e9eaec] overflow-hidden h-[260px] sm:h-[340px]">
      {state !== "ready" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={POSTER} alt="" className="absolute inset-0 w-full h-full object-cover" />
      )}
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label="3D model of the parts on a build plate: the star, its round lid, and two small button frames. Drag or use the arrow keys to spin it."
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-pan-y"
      />
      {state === "ready" && (
        <figcaption className="absolute left-2 bottom-2 px-1.5 py-0.5 bg-[#f5f3f0] text-[10px] sm:text-xs text-[#3a3632] pointer-events-none">drag to spin</figcaption>
      )}
    </figure>
  );
}
