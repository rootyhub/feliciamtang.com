"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// The big star you can grab and turn any way you like. It turns slowly by itself until you do.
// star-model.bin: vertex count, index count, then for each point its place, shade, material and direction, then the triangles.
const MODEL = "/habitgotchi/star-model.bin";
const SCREEN = "/habitgotchi/star-screen.png";
const STILL = "/habitgotchi/star.webp";

const SECONDS_PER_TURN = 11;
const EDGE = 1.3; // the canvas is this much bigger than the star's box, so no arm gets cut off
const TILT = (9 * Math.PI) / 180;

const VERTEX = `attribute vec3 p;attribute vec2 a;attribute vec3 n;uniform mat3 r;uniform float k;
varying vec3 vn;varying vec3 vw;varying vec2 vp;varying float occ;varying float mat;
void main(){vec3 q=p*.0025-70.;vp=q.xy;occ=a.x/255.;mat=a.y;vn=r*n;vw=r*(q+vec3(5.,8.,1.8));
float w=430.-vw.z;gl_Position=vec4(vw.xy*k,(w-300.)/260.*2.*w-w,w);}`;

// the same studio lighting as the pictures of the star
const FRAGMENT = `precision highp float;varying vec3 vn;varying vec3 vw;varying vec2 vp;varying float occ;varying float mat;uniform sampler2D cat;
float strip(vec3 r,vec3 c,vec3 u,vec3 v,float hu,float hv,float soft){float d=dot(r,c);if(d<=.02)return 0.;float a=abs(dot(r,u)/d),b=abs(dot(r,v)/d);return (1.-smoothstep(hu-soft,hu+soft,a))*(1.-smoothstep(hv-soft,hv+soft,b));}
vec3 room(vec3 r,float ro){vec3 kc=normalize(vec3(-.55,.72,.62)),ku=normalize(vec3(.75,0.,.665)),kv=cross(kc,ku);
vec3 sc=normalize(vec3(1.,.12,.18)),sv=normalize(vec3(-.18,0.,1.)),lc=normalize(vec3(-1.,-.1,-.05)),lv=normalize(vec3(.05,0.,-1.)),su=vec3(0.,1.,0.);
float k=strip(r,kc,ku,kv,.42,.28,.06+ro*.5)*3.4,s=strip(r,sc,su,sv,1.3,.16,.05+ro*.4)*2.2,l=strip(r,lc,su,lv,1.2,.12,.05+ro*.4)*1.6,g=.10+.22*smoothstep(-.4,1.,r.y);
return vec3(k+s*.75+l+g,k+s*.92+l*.55+g*1.05,k+s+l*.85+g*1.2);}
void main(){vec3 n=normalize(vn),v=normalize(vec3(-vw.xy,430.-vw.z));float nv=max(dot(n,v),.02);vec3 r=2.*dot(n,v)*n-v;
vec3 L1=normalize(vec3(-.5,.7,.65)),L2=normalize(vec3(.9,.15,.3)),L3=normalize(vec3(-.8,-.35,.35));
vec3 alb,E=vec3(0.);float ro,f0=.045,oc=occ,lit=1.,shine=smoothstep(0.,.75,occ);
if(mat<.5){alb=vec3(.020,.062,.93);ro=.24;}
else if(mat<1.5){alb=vec3(.012,.012,.016);ro=.4;}
else if(mat<2.5){alb=vec3(.25,.25,.27);ro=.3;f0=.6;}
else{alb=vec3(.004,.004,.006);ro=.02;oc=1.;shine=.55;vec2 u=vec2(vp.x/33.4+.5,.5-vp.y/33.4);if(length(vp)<16.7){E=pow(texture2D(cat,u).rgb,vec3(2.2));lit=0.;}}
float d1=clamp((dot(n,L1)+.18)/1.18,0.,1.),d2=max(dot(n,L2),0.),d3=max(dot(n,L3),0.),sky=.5+.5*n.y,o=.12+.88*oc,w=.4+.6*oc;
vec3 d=vec3((1.08*d1+.26*d2+.16*d3)*w+(.05+.17*sky)*o,(1.06*d1+.34*d2+.08*d3)*w+(.06+.18*sky)*o,(d1+.38*d2+.17*d3)*w+(.09+.20*sky)*o);
float fr=f0+(1.-f0)*pow(1.-nv,5.)*(1.-ro*.6);
if(mat<.5)E+=pow(max(dot(n,normalize(L1+v)),0.),14.)*.20*shine*vec3(.55,.75,1.);
vec3 c=alb*d+room(r,ro)*fr*shine+E;
if(lit>.5)c=mix(c,.7+.3*(1.-exp(-(c-.7)/.3)),step(.7,c));
c=clamp(c,0.,1.);gl_FragColor=vec4(mix(12.92*c,1.055*pow(max(c,.0031308),vec3(1./2.4))-.055,step(.0031308,c)),1.);}`;

type Turn = number[]; // a 3 by 3 rotation, row by row
const times = (a: Turn, b: Turn): Turn => a.map((_, i) => [0, 1, 2].reduce((sum, k) => sum + a[i - (i % 3) + k] * b[k * 3 + (i % 3)], 0));
function around(x: number, y: number, z: number, angle: number): Turn {
  const l = Math.hypot(x, y, z) || 1;
  [x, y, z] = [x / l, y / l, z / l];
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const t = 1 - c;
  return [c + x * x * t, x * y * t - z * s, x * z * t + y * s, y * x * t + z * s, c + y * y * t, y * z * t - x * s, z * x * t - y * s, z * y * t + x * s, c + z * z * t];
}
// keeps tiny rounding errors from bending the star after a lot of turning
function straighten(m: Turn): Turn {
  const l = Math.hypot(m[0], m[1], m[2]);
  const a = [m[0] / l, m[1] / l, m[2] / l];
  const d = a[0] * m[3] + a[1] * m[4] + a[2] * m[5];
  const b = [m[3] - d * a[0], m[4] - d * a[1], m[5] - d * a[2]];
  const k = Math.hypot(...b);
  const [p, q, r] = b.map((x) => x / k);
  return [...a, p, q, r, a[1] * r - a[2] * q, a[2] * p - a[0] * r, a[0] * q - a[1] * p];
}

// download once, before it's needed
let files: Promise<[ArrayBuffer, HTMLImageElement]> | null = null;
export function loadStar() {
  files ??= Promise.all([
    fetch(MODEL).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))),
    new Promise<HTMLImageElement>((done, fail) => {
      const picture = new Image();
      picture.onload = () => done(picture);
      picture.onerror = fail;
      picture.src = SCREEN;
    }),
  ]).catch((e) => {
    files = null; // try again next time
    throw e;
  });
  return files;
}

function prepare(gl: WebGLRenderingContext, file: ArrayBuffer, cat: HTMLImageElement) {
  const program = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  ["p", "a", "n"].forEach((name, i) => gl.bindAttribLocation(program, i, name));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("3D star failed to start");
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const [points, corners] = new Uint32Array(file, 0, 2);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(file, 8, points * 12), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(file, 8 + points * 12, corners), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, false, 12, 0);
  gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, false, 12, 6);
  gl.vertexAttribPointer(2, 3, gl.BYTE, true, 12, 8);
  [0, 1, 2].forEach((i) => gl.enableVertexAttribArray(i));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cat);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  for (const size of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, size, gl.LINEAR);
  gl.uniform1f(gl.getUniformLocation(program, "k"), (430 * 3.62 * 2) / 480 / EDGE);
  const rotation = gl.getUniformLocation(program, "r");
  return (m: Turn) => {
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(rotation, false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
    gl.drawElements(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0);
  };
}

// from: how far around the little star was, 0 to 1. waiting: what to show until the 3D star is ready.
export default function HabitgotchiStar3D({ from, waiting }: { from: number; waiting: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef(from);
  const [state, setState] = useState<"loading" | "ready" | "broken">("loading");

  useEffect(() => {
    const el = canvas.current;
    const gl = el?.getContext("webgl", { antialias: true, alpha: true });
    if (!el || !gl) {
      setState("broken");
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gone = false;
    let frame = 0;
    let last = 0;
    let turn = times(around(1, 0, 0, TILT), around(0, 1, 0, start.current * 2 * Math.PI));
    let push = [0, 0]; // keeps turning a little after you let go
    let own = still ? 0 : 1; // how much it turns by itself
    let held: { id: number; x: number; y: number; t: number } | null = null;
    let draw: ((m: Turn) => void) | null = null;

    const spin = (dx: number, dy: number) => {
      const far = Math.hypot(dx, dy);
      if (far > 1e-5) turn = times(around(dy, dx, 0, far), turn);
    };
    const paint = (t: number) => {
      if (gone) return;
      frame = requestAnimationFrame(paint);
      const seconds = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (!held) {
        spin(push[0] * seconds, push[1] * seconds);
        const calm = Math.exp(-2.2 * seconds);
        push = [push[0] * calm, push[1] * calm];
        if (!still) own = Math.min(1, own + seconds * 0.35);
        if (own > 0) turn = times(around(0, Math.cos(TILT), Math.sin(TILT), (own * seconds * 2 * Math.PI) / SECONDS_PER_TURN), turn);
      }
      turn = straighten(turn);
      const sharp = Math.min(2, window.devicePixelRatio || 1);
      const size = Math.round(el.offsetWidth * sharp);
      if (el.width !== size) el.width = el.height = size;
      draw?.(turn);
    };

    const down = (e: PointerEvent) => {
      push = [0, 0];
      own = 0;
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const reach = el.offsetWidth / EDGE / 2;
      const [dx, dy] = [(e.clientX - held.x) / reach, (e.clientY - held.y) / reach];
      const seconds = Math.max(0.008, (e.timeStamp - held.t) / 1000);
      spin(dx, dy);
      push = [push[0] * 0.5 + (dx / seconds) * 0.5, push[1] * 0.5 + (dy / seconds) * 0.5].map((x) => Math.max(-9, Math.min(9, x)));
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
    };
    const up = (e: PointerEvent) => {
      if (held && e.timeStamp - held.t > 90) push = [0, 0]; // held still before letting go
      held = null;
    };

    loadStar()
      .then(([file, cat]) => {
        if (gone) return;
        draw = prepare(gl, file, cat);
        draw(turn);
        setState("ready");
      })
      .catch(() => !gone && setState("broken"));
    frame = requestAnimationFrame((t) => {
      last = t;
      paint(t);
    });
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <>
      {state === "loading" && waiting}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {state === "broken" && <img src={STILL} alt="The Habitgotchi, a blue star with a yellow cat on its round screen" className="block w-full h-full" />}
      <canvas
        ref={canvas}
        role="img"
        aria-label="The Habitgotchi in 3D. Drag to turn it."
        style={{
          position: "absolute",
          left: `${(1 - EDGE) * 50}%`,
          top: `${(1 - EDGE) * 50}%`,
          width: `${EDGE * 100}%`,
          height: `${EDGE * 100}%`,
          touchAction: "none",
          visibility: state === "ready" ? "visible" : "hidden",
        }}
        className="cursor-grab active:cursor-grabbing"
      />
    </>
  );
}
