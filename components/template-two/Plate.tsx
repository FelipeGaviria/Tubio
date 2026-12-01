import type { CSSProperties } from "react";

import type { Blob } from "@/app/template-2/content";

// Plato visto desde arriba, dibujado solo con CSS: borde de cerámica + «bocados» de color.
// Cada bocado tiene una forma orgánica distinta según su posición en la lista.
const shapes = ["58% 42% 47% 53% / 52% 46% 54% 48%", "44% 56% 60% 40% / 48% 58% 42% 52%", "62% 38% 41% 59% / 45% 52% 48% 55%", "50% 50% 38% 62% / 60% 42% 58% 40%"];

export function Plate({ blobs, size = "100%", label, className = "" }: { blobs: Blob[]; size?: string; label?: string; className?: string }) {
  return (
    <div className={`t2-plate ${className}`} style={{ "--size": size } as CSSProperties} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <div className="t2-plate-food">
        {blobs.map(([x, y, s, color], i) => (
          <i
            key={i}
            style={{ left: `${x}%`, top: `${y}%`, width: `${s * 1.45}%`, height: `${s * 1.45 * (0.86 + (i % 3) * 0.08)}%`, background: color, borderRadius: shapes[i % shapes.length], rotate: `${(i * 47) % 360}deg` } as CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}
