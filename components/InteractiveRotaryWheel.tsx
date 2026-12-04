"use client";

import { KeyboardEvent, PointerEvent, useEffect, useRef, useState } from "react";
import { RotaryWheel } from "@/components/RotaryWheel";

const STEP = 10;
const RETURN_DELAY = 3000;

function pointerAngle(element: HTMLElement, x: number, y: number) {
  const bounds = element.getBoundingClientRect();
  return Math.atan2(y - (bounds.top + bounds.height / 2), x - (bounds.left + bounds.width / 2)) * 180 / Math.PI;
}

function shortestTurn(from: number, to: number) {
  return ((to - from + 540) % 360) - 180;
}

export function InteractiveRotaryWheel() {
  const [rotation, setRotation] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [returning, setReturning] = useState(false);
  const [tapped, setTapped] = useState(false);
  const lastAngle = useRef(0);
  const rawRotation = useRef(0);
  const rawFrom = useRef(0);
  const returnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const returnSounds = useRef<ReturnType<typeof setTimeout>[]>([]);
  const audioContext = useRef<AudioContext | null>(null);
  const noise = useRef<AudioBuffer | null>(null);
  const tooth = useRef(0);
  const lastTick = useRef(0);

  useEffect(() => () => {
    if (returnTimer.current) clearTimeout(returnTimer.current);
    if (settleTimer.current) clearTimeout(settleTimer.current);
    if (tapTimer.current) clearTimeout(tapTimer.current);
    returnSounds.current.forEach(clearTimeout);
  }, []);

  function clearTimers() {
    if (returnTimer.current) clearTimeout(returnTimer.current);
    if (settleTimer.current) clearTimeout(settleTimer.current);
    returnSounds.current.forEach(clearTimeout);
    returnSounds.current = [];
    returnTimer.current = null;
    settleTimer.current = null;
  }

  function scheduleReturn() {
    clearTimers();
    returnTimer.current = setTimeout(() => {
      rawFrom.current = rawRotation.current;
      setReturning(true);
      rawRotation.current = 0;
      setRotation(0);
      // Trinquete de regreso: un clic por diente recorrido, al ritmo de la animación (rápido al inicio, frenando al final).
      const teeth = Math.min(Math.round(Math.abs(rawFrom.current) / STEP), 28);
      returnSounds.current = Array.from({ length: teeth }, (_, i) => {
        const t = 1 - Math.pow(1 - (i + 1) / (teeth + 1), 1 / 3); // inversa de la curva ease-out
        return setTimeout(() => tick("return", 1 - i / Math.max(teeth, 1) * .55), Math.round(t * 950));
      });
      settleTimer.current = setTimeout(() => setReturning(false), 1100);
    }, RETURN_DELAY);
  }

  /**
   * Sonido de mecanismo de reloj: cada diente es un «tic» metálico muy corto y agudo (ruido por un filtro resonante
   * + un tintineo), alternando tic y tac como un escape de reloj. El toque inicial conserva su sonido de siempre.
   */
  function tick(kind: "tick" | "tac" | "return" = "tick", level = 1) {
    const now = performance.now();
    if (kind === "tick" && now - lastTick.current < 28) return; // giros muy rápidos: no se amontonan
    lastTick.current = now;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(kind === "tac" ? 10 : 3);
    try {
      const Context = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context) return;
      const ctx = audioContext.current ?? new Context();
      audioContext.current = ctx;
      if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
      const t = ctx.currentTime;
      if (kind === "tac") { // el toque de siempre
        const o = ctx.createOscillator(), g = ctx.createGain(), sn = ctx.createOscillator(), sg = ctx.createGain();
        o.type = "triangle"; sn.type = "square";
        o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(110, t + .02);
        g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .02);
        sn.frequency.setValueAtTime(1650, t); sg.gain.setValueAtTime(.055, t); sg.gain.exponentialRampToValueAtTime(.001, t + .012);
        o.connect(g).connect(ctx.destination); sn.connect(sg).connect(ctx.destination);
        o.start(t); sn.start(t); o.stop(t + .022); sn.stop(t + .014);
        return;
      }
      if (!noise.current) {
        const buf = ctx.createBuffer(1, Math.round(ctx.sampleRate * .02), ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 6);
        noise.current = buf;
      }
      const tock = tooth.current++ % 2 === 1; // tic… tac… tic… tac
      const pitch = tock ? .78 : 1;
      const out = ctx.createGain(); out.gain.value = (kind === "return" ? .5 : .6) * level; out.connect(ctx.destination);
      // Golpe del escape: ruido cortísimo y brillante.
      const src = ctx.createBufferSource(); src.buffer = noise.current;
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 14; bp.frequency.value = 5200 * pitch;
      const g1 = ctx.createGain(); g1.gain.setValueAtTime(1.4, t); g1.gain.exponentialRampToValueAtTime(.001, t + .012);
      src.connect(hp).connect(bp).connect(g1).connect(out); src.start(t); src.stop(t + .02);
      // Tintineo del metal: dos parciales inarmónicos que se apagan rápido.
      [[3150, .05, .03], [4870, .03, .018]].forEach(([fq, v, d]) => {
        const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = fq * pitch;
        const g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d);
        o.connect(g).connect(out); o.start(t); o.stop(t + d + .005);
      });
    } catch { /* El fidget sigue funcionando si el navegador bloquea audio. */ }
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    clearTimers();
    setReturning(false);
    tick("tac");
    setTapped(true);
    if (tapTimer.current) clearTimeout(tapTimer.current);
    tapTimer.current = setTimeout(() => setTapped(false), 260);
    setDragging(true);
    rawRotation.current = rotation;
    lastAngle.current = pointerAngle(event.currentTarget, event.clientX, event.clientY);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (!dragging || !event.isPrimary) return;
    const angle = pointerAngle(event.currentTarget, event.clientX, event.clientY);
    rawRotation.current += shortestTurn(lastAngle.current, angle) * 1.55;
    lastAngle.current = angle;
    const next = Math.round(rawRotation.current / STEP) * STEP;
    if (next !== rotation) tick();
    setRotation(next);
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    scheduleReturn();
  }

  function rotateWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    clearTimers();
    setReturning(false);
    const next = rotation + (event.key === "ArrowRight" ? STEP : -STEP);
    rawRotation.current = next;
    tick();
    setRotation(next);
    scheduleReturn();
  }

  return <div className={`interactive-rotary-wheel ${dragging ? "is-dragging" : ""} ${returning ? "is-returning" : ""} ${tapped ? "is-tapped" : ""}`} role="slider" tabIndex={0} aria-label="Rueda rotaria interactiva" aria-valuemin={0} aria-valuemax={359} aria-valuenow={((rotation % 360) + 360) % 360} aria-valuetext={`${rotation} grados`} title="Desliza el borde para girar"
    onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onKeyDown={rotateWithKeyboard} onContextMenu={(event) => event.preventDefault()}>
    <span className="interactive-wheel-face" style={{ transform: `rotate(${rotation}deg)` }}><RotaryWheel /></span>
  </div>;
}
