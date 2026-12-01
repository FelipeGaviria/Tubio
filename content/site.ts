export const landingTemplates = [
  { label: "Template 1", title: "Landing futurista para marca técnica", description: "Aurora en WebGL, panel en vivo, simulador que convierte en WhatsApp y paleta de comandos ⌘K.", href: "/template-1", status: "Plantilla insignia" },
  { label: "Template 2", title: "Restaurante con pedidos por WhatsApp", description: "Carta con filtros, pedido que suma solo, reservas y «abierto ahora» con la hora de Colombia.", href: "/template-2", status: "Lista para vender" },
  { label: "Template 3", title: "Landing editorial de narrativa visual", description: "Una composición cálida para marcas con historia, producto y una experiencia memorable.", href: "/template-3", status: "Exploración visual" },
  { label: "Template 4", title: "Biolink con parallax y datos personales", description: "Una tarjeta de perfil para reunir enlaces, trabajo y personalidad en una experiencia con movimiento.", href: "/template-4", status: "Experimento visual" },
  { label: "Template 5", title: "Biolink limpio para todo", description: "Enlaces, destacado, guardar contacto y compartir. Claro u oscuro según el teléfono.", href: "/template-5", status: "Base editable" },
];

export const site = {
  name: "TuBio",
  tagline: "Landings claras para negocios que quieren vender mejor.",
  description:
    "Diseño y desarrollo de páginas web y landings en Colombia: rápidas, responsive y fáciles de editar, para marcas personales, negocios locales y emprendimientos que quieren vender mejor.",
  seoTitle: "Diseño de páginas web y landings en Colombia",
  // Dominio oficial para SEO (canonical, sitemap, robots, datos estructurados). tubio.online redirige a www.
  // No depende de NEXT_PUBLIC_SITE_URL: en Vercel apuntaba a tubio.vercel.app, que es otro sitio.
  url: process.env.NODE_ENV === "production" ? "https://www.tubio.online" : "http://localhost:3000",
  contact: {
    whatsapp: "573004318932",
    email: "hola@tubio.co",
    city: "Colombia",
  },
  navigation: [
    { label: "Inicio", href: "/" },
    { label: "Social Calendars", href: "/social-calendars" },
    { label: "Asistencias", href: "/asistencias" },
    { label: "Rotaract", href: "/rotaract" },
    { label: "Orden", href: "/orden" },
  ],
  hero: {
    eyebrow: "Colección digital / 01",
    title: "Tu idea. Tu estilo. Tu bio.",
    body:
      "Diseñamos experiencias digitales precisas, memorables y listas para conectar tu trabajo con las personas correctas.",
    primaryAction: "Hablemos",
    secondaryAction: "Explorar",
  },
  metrics: [
    { value: "01", label: "Diseño creado a tu medida" },
    { value: "24/7", label: "Tu marca siempre disponible" },
    { value: "100%", label: "Responsive desde el inicio" },
  ],
  services: [
    {
      title: "Landing de venta",
      description:
        "Una página enfocada en explicar una oferta, responder dudas y llevar al visitante a WhatsApp o formulario.",
    },
    {
      title: "Web profesional",
      description:
        "Estructura para marcas personales, negocios locales, restaurantes, hoteles, inmobiliarias o servicios profesionales.",
    },
    {
      title: "Sistema editable",
      description:
        "Contenido organizado para cambiar textos, secciones y llamadas a la acción sin rehacer todo el proyecto.",
    },
  ],
  process: [
    "Brief del cliente, objetivo y publico.",
    "Arquitectura de secciones y mensajes clave.",
    "Diseño responsive y desarrollo en Next.js.",
    "Revisión, ajustes, GitHub y deploy en Vercel.",
  ],
  landingWheel: [
    {
      title: "Restaurante local",
      status: "Menú + reservas",
      kind: "food",
      href: "#contacto",
    },
    {
      title: "Marca personal",
      status: "Perfil + agenda",
      kind: "profile",
      href: "#contacto",
    },
    {
      title: "Hotel boutique",
      status: "Habitaciones + WhatsApp",
      kind: "hotel",
      href: "#contacto",
    },
    {
      title: "Servicio profesional",
      status: "Confianza + leads",
      kind: "service",
      href: "#contacto",
    },
    {
      title: "Catálogo simple",
      status: "Productos + contacto",
      kind: "catalog",
      href: "#contacto",
    },
    {
      title: "Evento o lanzamiento",
      status: "Fecha + registro",
      kind: "event",
      href: "#contacto",
    },
  ],
  faqs: [
    {
      question: "¿Esto está conectado a RiBuzz?",
      answer:
        "No. TuBio es un proyecto independiente, con su propio código, contenido y configuración.",
    },
    {
      question: "¿Necesita base de datos para funcionar?",
      answer:
        "No para una landing inicial. Puede operar con WhatsApp, email y contenido estatico. Si un cliente necesita login, pagos o panel, se agrega despues con alcance aparte.",
    },
    {
      question: "¿Es seguro para publicar?",
      answer:
        "La base es segura para un sitio informativo: no expone secretos, no ejecuta HTML externo y no tiene endpoints publicos innecesarios.",
    },
  ],
};

export function whatsappUrl(message = "¡Hola! ¿Cómo estás? Vi tu página y me gustaría hablar contigo sobre una idea que tengo 😊") {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${site.contact.whatsapp}?text=${encoded}`;
}
