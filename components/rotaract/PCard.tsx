/**
 * Tarjeta tipo foto: marco blanco con borde suave, la imagen (o bloque de color) adentro
 * con un borde concéntrico, y el texto abajo: título grande a la izquierda, dato pequeño a la derecha.
 */
export function PCard({ media, title, meta, sub, tone, onClick, className = "", label, style }: {
  media: React.ReactNode; title: React.ReactNode; meta?: React.ReactNode; sub?: React.ReactNode;
  tone?: string; onClick?: () => void; className?: string; label?: string; style?: React.CSSProperties;
}) {
  const props = { className: `rx-pcard ${onClick ? "is-btn" : ""} ${className}`, style: { ...(tone ? { "--tone": tone } : {}), ...style } as React.CSSProperties };
  const inner = <>
    <span className="rx-pcard-media">{media}</span>
    <span className="rx-pcard-cap"><strong>{title}</strong>{(meta || sub) && <span><b>{meta}</b>{sub && <small>{sub}</small>}</span>}</span>
  </>;
  return onClick ? <button type="button" {...props} onClick={onClick} aria-label={label}>{inner}</button> : <article {...props}>{inner}</article>;
}
