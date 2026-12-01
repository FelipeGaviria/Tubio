# Kit de integración · Tarifario MERO 2026

Este paquete contiene únicamente el tarifario de MERO: interfaz, recursos visuales, conversión USD/COP, TRM, calculadora, animación de burbujas, botón para compartir y metadatos para compartir el enlace.

No incluye TuBio, sus menús, rutas privadas, ni credenciales de ninguna plataforma.

## Qué necesita el proyecto destino

- Next.js App Router y React.
- `next/image` (ya incluido en cualquier proyecto Next moderno).
- Las fuentes **Oswald** y **Roboto**; pueden configurarse desde `next/font/google` o sustituirse por las fuentes propias del proyecto.

No requiere instalar paquetes adicionales.

## Instalación rápida

1. Copiar `src/app/tarifario/page.tsx` a `app/tarifario/page.tsx`.
2. Copiar `src/components/mero/` a `components/mero/`.
3. Copiar `public/images/mero/` al mismo destino dentro de `public/`.
4. Importar `src/styles/mero-tarifario.css` desde el CSS global del proyecto, o copiar su contenido al CSS global.
5. Copiar `src/app/api/trm/route.ts` a `app/api/trm/route.ts` para tener conversión con TRM diaria. Si el proyecto ya tiene una ruta equivalente, puede conservar la suya siempre que devuelva `{ value, dateLabel }`.

La página está preparada para vivir en `/tarifario`. Si la ruta cambia, ajustar `metadata.openGraph.url`.

## Edición global de tarifas (opcional)

Sin backend configurado, el tarifario funciona para consulta, cálculo y conversión, pero el botón de edición no guarda cambios. Para habilitar cambios compartidos entre todos los visitantes se debe conectar una base de datos o API propia.

El componente ya espera estas variables públicas si se usa Supabase:

```env
NEXT_PUBLIC_MERO_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_MERO_SUPABASE_PUBLISHABLE_KEY=tu_llave_publica
```

Implementar en ese proyecto:

- una tabla o documento `mero_tariff_config` con una fila `id = current` y una columna JSON `services`;
- una función autenticada `update-mero-tariffs` que valide la clave del editor en servidor, limite intentos y actualice esa fila;
- reglas de lectura pública y escritura exclusiva de la función del servidor.

Nunca poner la clave de edición en el navegador ni reutilizar las credenciales de TuBio.

## Recursos incluidos

- `logo-mero.png`: logo, favicon y vista previa al compartir.
- `reef.png`, `ui.png`, `ui-2.png`: detalles visuales del tarifario.

## Notas para quien implemente

- Los valores base están en USD y se convierten a COP usando la TRM de la ruta `/api/trm`.
- Las tarifas de animación a 24 FPS recalculan el valor por segundo al elegir 1s, 2s o 3s; el valor unitario por dibujo se conserva coherente.
- La calculadora usa frame/dibujo único cuando el servicio lo aplica.
- Las rutas de tutorial y plantilla de cuenta de cobro ya están en la página y se pueden reemplazar si MERO las actualiza.
