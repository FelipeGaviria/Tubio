// ============================================================================
// Template 5 · Biolink estándar: un enlace para todo, limpio y rápido.
// TODO el contenido vive aquí. El tema claro/oscuro sigue al teléfono.
// ============================================================================

export const profile = {
  name: "Valentina Ríos",
  initials: "VR",
  role: "Fotógrafa de retrato y bodas",
  location: "Medellín, Colombia",
  bio: "Fotos que se sienten como el día en que las tomaste. Retrato, parejas y bodas en todo Colombia.",
  status: "Agenda abierta 2027",
  verified: true,
  phone: "+573004318932", // número de muestra (TuBio)
  email: "hola@valentinarios.co",
  website: "https://valentinarios.co",
  accent: "#ff6b4a",
};

export type IconName = "instagram" | "tiktok" | "behance" | "whatsapp" | "mail" | "camera" | "calendar" | "bag" | "book" | "star";

export const socials: { label: string; href: string; icon: IconName }[] = [
  { label: "Instagram", href: "https://instagram.com", icon: "instagram" },
  { label: "TikTok", href: "https://tiktok.com", icon: "tiktok" },
  { label: "Behance", href: "https://behance.net", icon: "behance" },
  { label: "WhatsApp", href: `https://wa.me/${profile.phone.replace("+", "")}`, icon: "whatsapp" },
  { label: "Correo", href: `mailto:${profile.email}`, icon: "mail" },
];

export const featured = {
  badge: "Nuevo",
  title: "Mini sesiones de Navidad",
  body: "20 minutos · 10 fotos editadas · 13 y 14 de diciembre",
  cta: "Separar mi cupo",
  href: `https://wa.me/${profile.phone.replace("+", "")}?text=${encodeURIComponent("Hola Valentina, quiero separar un cupo en las mini sesiones de Navidad.")}`,
};

export const links: { title: string; note: string; href: string; icon: IconName }[] = [
  { title: "Portafolio", note: "Bodas, parejas y retrato", href: "https://valentinarios.co", icon: "camera" },
  { title: "Reservar una sesión", note: "Respuesta en menos de 24 h", href: `https://wa.me/${profile.phone.replace("+", "")}?text=${encodeURIComponent("Hola Valentina, quiero reservar una sesión.")}`, icon: "calendar" },
  { title: "Tienda de prints", note: "Ediciones firmadas y numeradas", href: "https://valentinarios.co", icon: "bag" },
  { title: "Guía gratis: cómo posar sin pena", note: "PDF de 12 páginas", href: "https://valentinarios.co", icon: "book" },
  { title: "Lo que dicen mis parejas", note: "★ 5,0 · 96 reseñas", href: "https://valentinarios.co", icon: "star" },
];
