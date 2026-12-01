# Dependencias

No se requieren paquetes adicionales sobre Next.js, React y React DOM.

El kit utiliza APIs nativas del navegador (`navigator.share`, `navigator.clipboard`, `fetch`) y componentes propios de Next (`next/image`, metadatos y route handlers).

La persistencia global de tarifas es opcional. El adaptador incluido está preparado para Supabase mediante variables de entorno, pero cualquier API segura que implemente lectura y actualización del JSON de tarifas puede reemplazarlo.
