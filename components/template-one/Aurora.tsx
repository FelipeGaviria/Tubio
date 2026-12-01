"use client";

import { useEffect, useRef } from "react";

// Aurora solar en WebGL puro (sin librerías). Un solo shader de pantalla completa:
// ruido fractal que fluye, tintado con los acentos de la marca y atraído por el cursor.
// Rinde a media resolución, se pausa fuera de pantalla o con la pestaña oculta y,
// con «reducir movimiento», dibuja un solo cuadro quieto.

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform vec3 a;uniform vec3 b;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,s=.5;for(int i=0;i<5;i++){v+=s*n(p);p=p*2.03+vec2(1.7,9.2);s*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/r;vec2 q=(gl_FragCoord.xy-.5*r)/r.y;
  vec2 mm=(m-.5)*vec2(r.x/r.y,1.);
  float d=length(q-mm);
  vec2 w=q+.18*vec2(fbm(q*1.6+t*.05),fbm(q*1.6-t*.04+3.1));
  w+= (q-mm)*.12*exp(-d*2.2);
  float f=fbm(w*2.2+vec2(0.,t*.06));
  float band=smoothstep(.2,.9,f)*smoothstep(1.15,.15,abs(w.y+.18-.25*sin(w.x*1.6+t*.15)));
  vec3 col=mix(a,b,smoothstep(-.6,.8,w.x+.3*f));
  vec3 base=vec3(.016,.022,.04);
  vec3 c=base+col*band*.9+col*.18*exp(-d*3.)*(.6+.4*f);
  c*=smoothstep(1.25,.2,length((uv-vec2(.5,.62))*vec2(1.,1.35)));
  c+= (h(gl_FragCoord.xy+t)-.5)*.018;
  gl_FragColor=vec4(c,1.);
}`;

const hexToRgb = (hex: string) => {
  const v = parseInt(hex.replace("#", ""), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
};

export function Aurora({ from, to }: { from: string; to: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!canvas || !gl) return; // Sin WebGL queda el degradado CSS de respaldo.

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uR = gl.getUniformLocation(prog, "r");
    const uT = gl.getUniformLocation(prog, "t");
    const uM = gl.getUniformLocation(prog, "m");
    gl.uniform3fv(gl.getUniformLocation(prog, "a"), hexToRgb(from));
    gl.uniform3fv(gl.getUniformLocation(prog, "b"), hexToRgb(to));

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scale = Math.min(window.devicePixelRatio || 1, 2) * 0.5;
    const target = { x: 0.62, y: 0.55 };
    const mouse = { x: 0.62, y: 0.55 };
    let raf = 0;
    let visible = true;
    const start = performance.now();

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uR, canvas.width, canvas.height);
    };

    const draw = (now: number) => {
      mouse.x += (target.x - mouse.x) * 0.04;
      mouse.y += (target.y - mouse.y) * 0.04;
      gl.uniform1f(uT, reduced ? 12 : (now - start) / 1000);
      gl.uniform2f(uM, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      draw(now);
      raf = visible && !document.hidden && !reduced ? requestAnimationFrame(loop) : 0;
    };
    const play = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };

    const onPointer = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      target.x = (event.clientX - box.left) / box.width;
      target.y = 1 - (event.clientY - box.top) / box.height;
    };

    const observer = new ResizeObserver(() => { resize(); if (reduced) draw(performance.now()); });
    observer.observe(canvas);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; play(); });
    io.observe(canvas);
    const onVisibility = () => play();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", onPointer, { passive: true });
    resize();
    if (reduced) draw(performance.now());
    else play();
    canvas.dataset.ready = "true";

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointer);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [from, to]);

  return <canvas ref={canvasRef} className="t1-aurora" aria-hidden="true" />;
}
