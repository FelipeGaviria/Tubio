"use client";

import { useEffect } from "react";

// Efectos livianos de la Template 1, con un solo listener cada uno:
// 1) foco de luz que sigue el cursor en tarjetas .t1-spot
// 2) cifras que cuentan hacia arriba al aparecer ([data-count])
// 3) barra superior que se condensa al hacer scroll
export function Effects() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const onMove = (event: PointerEvent) => {
      const el = (event.target as Element | null)?.closest<HTMLElement>(".t1-spot");
      if (!el) return;
      const box = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${event.clientX - box.left}px`);
      el.style.setProperty("--my", `${event.clientY - box.top}px`);
    };
    if (fine) document.addEventListener("pointermove", onMove, { passive: true });

    const format = (el: HTMLElement, v: number) => {
      const d = Number(el.dataset.decimals ?? 0);
      el.textContent = v.toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
    };
    const counters = [...document.querySelectorAll<HTMLElement>("[data-count]")];
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        const el = entry.target as HTMLElement;
        const end = Number(el.dataset.count);
        if (reduced) { format(el, end); continue; }
        const t0 = performance.now();
        const step = (now: number) => {
          const p = Math.min(1, (now - t0) / 1400);
          format(el, end * (1 - Math.pow(1 - p, 4)));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    }, { threshold: 0.6 });
    counters.forEach((el) => { format(el, 0); io.observe(el); });

    const bar = document.querySelector<HTMLElement>(".t1-nav");
    const onScroll = () => bar?.classList.toggle("is-scrolled", window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      document.removeEventListener("pointermove", onMove);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return null;
}
