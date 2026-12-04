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

  /** Sonido de engranaje: golpe metálico filtrado con resonancia + un «tok» grave; cada diente suena un poco distinto. */
  function tick(kind: "tick" | "tac" | "return" = "tick", level = 1) {
    const now = performance.now();
    if (kind === "tick" && now - lastTick.current < 22) return; // giros muy rápidos: no se amontonan los clics
    lastTick.current = now;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(kind === "tac" ? 10 : 4);
    try {
      const Context = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context) return;
      const ctx = audioContext.current ?? new Context();
      audioContext.current = ctx;
      if (!noise.current) {
        const buf = ctx.createBuffer(1, Math.round(ctx.sampleRate * .05), ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 3);
        noise.current = buf;
      }
      if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
      const t = ctx.currentTime;
      const vary = [1, .93, 1.06, .97, 1.03, .9][tooth.current++ % 6]; // dientes ligeramente distintos
      const tap = kind === "tac", back = kind === "return";
      const out = ctx.createGain();
      out.gain.value = (tap ? .55 : back ? .38 : .45) * level;
      out.connect(ctx.destination);
      // 1) Clic metálico: ruido corto por un filtro de banda resonante.
      const src = ctx.createBufferSource(); src.buffer = noise.current;
      const band = ctx.createBiquadFilter(); band.type = "bandpass"; band.Q.value = tap ? 6 : 9;
      band.frequency.value = (tap ? 2300 : back ? 2900 : 3400) * vary;
      const g1 = ctx.createGain(); g1.gain.setValueAtTime(.9, t); g1.gain.exponentialRampToValueAtTime(.001, t + (tap ? .05 : .035));
      src.connect(band).connect(g1).connect(out); src.start(t); src.stop(t + .06);
      // 2) Cuerpo del engranaje: «tok» grave muy corto.
      const body = ctx.createOscillator(); body.type = "sine";
      body.frequency.setValueAtTime((tap ? 210 : back ? 150 : 180) * vary, t);
      body.frequency.exponentialRampToValueAtTime(70, t + .045);
      const g2 = ctx.createGain(); g2.gain.setValueAtTime(tap ? .5 : .32, t); g2.gain.exponentialRampToValueAtTime(.001, t + .05);
      body.connect(g2).connect(out); body.start(t); body.stop(t + .055);
      // 3) Brillo metálico: un armónico agudo que se apaga rápido.
      const ring = ctx.createOscillator(); ring.type = "triangle"; ring.frequency.value = (tap ? 1900 : 2600) * vary;
      const g3 = ctx.createGain(); g3.gain.setValueAtTime(.06, t); g3.gain.exponentialRampToValueAtTime(.0005, t + .03);
      ring.connect(g3).connect(out); ring.start(t); ring.stop(t + .035);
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
