// ============================================================================
// Template 2 · «Fogón Ladera»: landing para restaurante con pedidos por WhatsApp.
// TODO el contenido vive aquí: datos del local, horario, carta y textos.
// Los platos se dibujan con CSS a partir de sus «bocados» (manchas de color).
// ============================================================================

export const place = {
  name: "Fogón Ladera",
  tagline: "Cocina de leña · Medellín",
  since: "Desde 1987",
  whatsapp: "573004318932", // número de muestra (TuBio): cambiar por el del restaurante
  phone: "+57 300 431 8932",
  address: "Cra. 35 #8A-12, El Poblado, Medellín",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=El+Poblado+Medell%C3%ADn",
  instagram: "https://instagram.com",
  rating: 4.8,
  reviews: 1240,
  deliveryNote: "Domicilios en El Poblado, Envigado y Laureles.",
};

// Horario por día (0 = domingo). null = cerrado. Horas en formato 24 h, hora de Colombia.
export const schedule: ({ open: number; close: number } | null)[] = [
  { open: 12, close: 18 }, // domingo
  null, // lunes
  { open: 12, close: 22 },
  { open: 12, close: 22 },
  { open: 12, close: 22 },
  { open: 12, close: 23 },
  { open: 12, close: 23 }, // sábado
];
export const dayNames = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export const hero = {
  kicker: "Fuego lento, sabor de casa",
  title: ["Cocina de leña,", "sin afán."],
  body: "Recetas de la montaña antioqueña hechas al carbón y a la leña, como en la finca de la abuela. Ven a sentarte o pide a domicilio en un par de toques.",
};

// Un bocado = una mancha de comida sobre el plato: posición (x, y en %), tamaño (% del plato) y color.
export type Blob = [x: number, y: number, size: number, color: string];
export type Dish = { id: string; name: string; desc: string; price: number; tags?: ("veg" | "picante" | "favorito")[]; plate: Blob[]; rim?: string };

export const menu: { id: string; label: string; dishes: Dish[] }[] = [
  {
    id: "entradas",
    label: "Para empezar",
    dishes: [
      { id: "empanadas", name: "Empanadas de pipián", desc: "Seis, crocantes, con ají de la casa y limón.", price: 12000, tags: ["favorito"], plate: [[32, 38, 26, "#e0a23a"], [58, 30, 26, "#d9952f"], [46, 58, 26, "#e6ab45"], [72, 58, 16, "#3f8a3a"], [70, 72, 10, "#f2d65a"]] },
      { id: "arepa", name: "Arepa de chócolo con quesito", desc: "Maíz tierno a la plancha, quesito fresco y mantequilla.", price: 14000, tags: ["veg"], plate: [[50, 50, 56, "#f2c94c"], [50, 50, 30, "#fbf3dc"], [66, 34, 10, "#e8a33a"]] },
      { id: "chicharron", name: "Chicharrón crocante", desc: "Tocino de cerdo carnudo, arepa tela y limón mandarino.", price: 18000, plate: [[40, 42, 34, "#b8642a"], [62, 56, 28, "#a85522"], [30, 66, 16, "#f6e7b8"], [70, 30, 12, "#9fc54a"]] },
    ],
  },
  {
    id: "fuertes",
    label: "Fuertes",
    dishes: [
      { id: "bandeja", name: "Bandeja de leña", desc: "Frijoles, arroz, carne molida, chicharrón, huevo, maduro, arepa y aguacate.", price: 42000, tags: ["favorito"], plate: [[34, 34, 30, "#7a3b24"], [64, 30, 24, "#fbf6ea"], [70, 58, 22, "#b8642a"], [44, 64, 22, "#e1a640"], [56, 46, 12, "#f6d44a"], [26, 58, 16, "#7da843"], [52, 80, 14, "#f2c46a"]] },
      { id: "trucha", name: "Trucha al ajillo", desc: "Trucha de río entera, ajo dorado, papas criollas y ensalada.", price: 38000, plate: [[50, 46, 52, "#d98f6b"], [50, 46, 34, "#eab08d"], [28, 72, 14, "#f2cd4b"], [42, 78, 12, "#f0c040"], [72, 72, 18, "#7da843"]] },
      { id: "ajiaco", name: "Ajiaco de la abuela", desc: "Tres papas, pollo desmechado, mazorca, guascas, crema y alcaparras.", price: 32000, plate: [[50, 50, 70, "#e9c75a"], [44, 44, 18, "#fbf6ea"], [62, 58, 14, "#f5e3a0"], [36, 62, 10, "#5c8a32"], [60, 36, 8, "#5c8a32"]] },
      { id: "hongos", name: "Hongos a la leña", desc: "Orellanas y champiñones ahumados sobre arroz de coco y plátano.", price: 34000, tags: ["veg"], plate: [[50, 54, 50, "#f3ead2"], [42, 42, 20, "#8a6a4b"], [60, 46, 18, "#a07a55"], [52, 62, 16, "#6f5238"], [30, 30, 12, "#e9b35a"]] },
      { id: "costilla", name: "Costilla BBQ de panela", desc: "Costilla de cerdo glaseada en panela y ají, con yuca frita.", price: 45000, tags: ["picante"], plate: [[46, 42, 44, "#8f2f1d"], [46, 42, 28, "#b6452a"], [70, 68, 22, "#f2d48a"], [28, 72, 12, "#7da843"]] },
    ],
  },
  {
    id: "postres",
    label: "Postres",
    dishes: [
      { id: "brevas", name: "Brevas con arequipe", desc: "Brevas caladas, arequipe de la casa y quesito.", price: 12000, tags: ["veg"], plate: [[38, 44, 24, "#5a3a2a"], [62, 44, 24, "#4f3223"], [50, 66, 22, "#c98a3e"], [50, 66, 10, "#fbf3dc"]] },
      { id: "natas", name: "Postre de natas", desc: "Receta bogotana de la abuela, con un toque de canela.", price: 14000, tags: ["veg"], plate: [[50, 50, 48, "#f3dca0"], [50, 50, 24, "#e9c06a"], [62, 36, 6, "#8a4a2a"]] },
    ],
  },
  {
    id: "bebidas",
    label: "Bebidas",
    dishes: [
      { id: "limonada", name: "Limonada de panela", desc: "Panela, limón y hierbabuena fresca.", price: 9000, tags: ["veg"], plate: [[50, 50, 46, "#d9c36a"], [50, 50, 30, "#e8d98a"], [64, 38, 12, "#4f9a45"]] },
      { id: "cafe", name: "Café de origen Jardín", desc: "Tinto o pintadito, de una finca en Jardín, Antioquia.", price: 6000, tags: ["veg"], plate: [[50, 50, 40, "#3a2418"], [50, 50, 30, "#5a3a26"], [44, 44, 8, "#c79a6a"]] },
      { id: "michelada", name: "Michelada de mango biche", desc: "Cerveza, mango biche, limón, sal y pimienta.", price: 16000, tags: ["picante"], plate: [[50, 50, 46, "#e6a23a"], [50, 50, 30, "#f2c14a"], [36, 36, 10, "#8bb53a"], [62, 64, 8, "#c0392b"]] },
    ],
  },
];

export const story = {
  title: "Tres generaciones atizando el mismo fogón.",
  body: "Doña Inés abrió la primera cocina en una casa de bahareque en la ladera. Hoy sus nietos siguen prendiendo la leña a las seis de la mañana, cocinando los frijoles toda la mañana y moliendo el maíz a mano.",
  facts: [
    { value: "6 h", label: "de leña para los frijoles" },
    { value: "100 %", label: "maíz molido en casa" },
    { value: "38", label: "años sin apagar el fogón" },
  ],
};

export const reviews = [
  { text: "La bandeja más honesta de Medellín. Los frijoles saben a domingo en la finca.", author: "Juliana T.", source: "Google" },
  { text: "Pedí por WhatsApp y en 35 minutos estaba en mi casa, todavía calientico.", author: "Mateo G.", source: "Google" },
  { text: "Las empanadas de pipián no tienen comparación. Volveremos cada mes.", author: "Familia Restrepo", source: "Instagram" },
];

export const waLink = (message: string) => `https://wa.me/${place.whatsapp}?text=${encodeURIComponent(message)}`;
export const cop = (value: number) => `$${value.toLocaleString("es-CO")}`;
