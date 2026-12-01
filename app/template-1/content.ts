// ============================================================================
// Template 1 · «Solsticio»: landing para marca técnica (energía solar B2B).
// TODO el contenido vive aquí. Para adaptarla a otra marca se cambia este
// archivo (textos, cifras, colores de acento y la lógica del simulador) y,
// si hace falta, las variables --t1-* al inicio de template-one.css.
// ============================================================================

export const brand = {
  name: "Solsticio",
  descriptor: "Energía solar inteligente",
  city: "Medellín, Colombia",
  whatsapp: "573004318932", // número de muestra (TuBio): cambiar por el de la marca
  email: "hola@solsticio.energy",
  // Acentos: el degradado de marca va del primero al segundo.
  accent: { from: "#ffb547", to: "#5ce1e6" },
};

export const nav = [
  { label: "Plataforma", href: "#plataforma" },
  { label: "Cómo funciona", href: "#proceso" },
  { label: "Simulador", href: "#simulador" },
  { label: "Preguntas", href: "#preguntas" },
];

export const hero = {
  kicker: "Nuevo · Monitoreo en tiempo real incluido",
  titleTop: "Tu empresa,",
  titleAccent: "alimentada por el sol.",
  body: "Diseñamos, instalamos y monitoreamos sistemas solares para empresas en Colombia. Bajas tu factura desde el primer mes y ves cada kilovatio en vivo.",
  primary: "Calcular mi ahorro",
  secondary: "Hablar con un ingeniero",
};

// Datos del panel «en vivo» del hero (simulados, se animan en el navegador).
export const dashboard = {
  site: "Planta Itagüí · 184 kWp",
  nowKw: 132.4,
  todayKwh: 846,
  savingsToday: 761_400,
  co2Kg: 107,
  // Curva de producción del día (0–1), una muestra por hora de 5 a. m. a 7 p. m.
  curve: [0, 0.04, 0.14, 0.31, 0.52, 0.7, 0.84, 0.94, 1, 0.97, 0.88, 0.72, 0.5, 0.27, 0.08],
};

export const clients = ["Fábrica Ceiba", "Andes Frío", "Molinos Ocaso", "Clínica Altamar", "Grupo Ladera", "Hotel Ceniza", "Textiles Norte", "Agro Valle"];

export const metrics = [
  { value: 38, suffix: " MWp", label: "instalados en Colombia" },
  { value: 62, suffix: "%", label: "de ahorro promedio en la factura" },
  { value: 3.4, suffix: " años", label: "de retorno promedio", decimals: 1 },
  { value: 99.6, suffix: "%", label: "de disponibilidad monitoreada", decimals: 1 },
];

export const features = {
  title: "Una planta solar que se maneja como software.",
  body: "Ingeniería a la medida, equipos de primera línea y una plataforma que te muestra qué produce, cuánto ahorras y qué necesita atención.",
  items: [
    { key: "monitor", title: "Monitoreo en vivo", body: "Producción, consumo y ahorro minuto a minuto desde el celular." },
    { key: "panels", title: "Cada panel, visible", body: "Detectamos sombras, suciedad o fallas por módulo antes de que cuesten." },
    { key: "finance", title: "Financiación a tu medida", body: "Compra, leasing o pago por energía: sin inversión inicial si lo prefieres." },
    { key: "incentives", title: "Beneficios tributarios", body: "Te acompañamos con los incentivos de la Ley 1715 para energías renovables." },
    { key: "maintenance", title: "Mantenimiento incluido", body: "Limpieza, inspección térmica y reportes trimestrales." },
    { key: "warranty", title: "25 años de garantía", body: "Garantía de producción en paneles y 10 años en inversores." },
  ],
};

export const process = [
  { step: "01", title: "Diagnóstico", body: "Analizamos tus facturas y tu cubierta con imágenes satelitales. Sin costo." },
  { step: "02", title: "Diseño", body: "Simulamos la producción hora a hora y te entregamos una propuesta con cifras claras." },
  { step: "03", title: "Instalación", body: "Montaje certificado en días, sin detener tu operación." },
  { step: "04", title: "Monitoreo", body: "Desde el día uno ves tu planta en vivo y nosotros la cuidamos." },
];

// Simulador de ahorro. Valores de referencia para Colombia (2026), editables.
// El resultado es una ESTIMACIÓN y así se le dice al usuario.
export const simulator = {
  title: "¿Cuánto ahorrarías?",
  body: "Mueve la barra con el valor de tu factura de energía mensual. Te mostramos un estimado al instante.",
  billMin: 500_000,
  billMax: 40_000_000,
  billStep: 100_000,
  billDefault: 6_000_000,
  tariffCopPerKwh: 920, // tarifa comercial promedio
  coverage: 0.62, // porcentaje del consumo que cubre el sistema
  kwhPerKwpMonth: 126, // producción mensual por kWp en el Valle de Aburrá
  panelKw: 0.6, // panel de 600 W
  costCopPerKwp: 4_400_000, // instalado, con inversores y estructura
  co2KgPerKwh: 0.126, // factor de emisión de la red colombiana
  disclaimer: "Estimación referencial. La propuesta final depende de tu consumo real, tu cubierta y tu tarifa.",
};

export const testimonials = [
  { quote: "Pasamos de mirar la factura con miedo a revisarla con gusto. El tablero en vivo cambió cómo decidimos.", name: "Laura M.", role: "Gerente de operaciones, Andes Frío" },
  { quote: "Instalaron un sábado y el lunes ya estábamos produciendo. Cero interrupciones en planta.", name: "Andrés R.", role: "Jefe de mantenimiento, Fábrica Ceiba" },
  { quote: "La propuesta traía cada número explicado. Fue la decisión más fácil del año.", name: "Catalina P.", role: "Directora financiera, Grupo Ladera" },
];

export const faqs = [
  { q: "¿Necesito invertir dinero al inicio?", a: "No necesariamente. Puedes comprar el sistema, tomarlo en leasing o pagar solo por la energía que produce." },
  { q: "¿Qué pasa en días nublados o de noche?", a: "Tu empresa sigue conectada a la red. El sistema produce menos con nubes y nada de noche; la red cubre la diferencia automáticamente." },
  { q: "¿Cuánto tarda la instalación?", a: "Entre 3 y 15 días según el tamaño, y la planificamos para no detener tu operación." },
  { q: "¿Qué mantenimiento necesita?", a: "Muy poco: limpieza periódica e inspecciones. Está incluido el primer año y lo vigilamos en remoto siempre." },
];

export const finalCta = {
  title: "Empieza a producir tu propia energía.",
  body: "Agenda un diagnóstico gratuito. En 48 horas tienes una propuesta con cifras reales.",
  primary: "Agendar diagnóstico",
};

export const waLink = (message: string) => `https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(message)}`;
