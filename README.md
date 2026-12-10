# Football_Manager_Cup

PWA responsive para crear y conservar torneos deportivos. La fase actual permite guardar torneos, administrar equipos y plantillas de hasta 25 jugadores, registrar participantes individuales, inscribirlos a un torneo y generar una liga a una vuelta con fechas, horas y cancha editables. Cada liga muestra una tabla de posiciones calculada con los resultados; en torneos por equipos también se pueden registrar y corregir los goleadores. Los datos se comparten en Supabase entre dispositivos que ingresen el mismo PIN. La vista de prueba está separada de la lista personal.

## Configuración local

1. Conserva el `.env.local` existente y añade las variables que le falten; úsalo como referencia de `.env.example`.
2. En Supabase, abre el proyecto **Football_Manager_Cup** y copia la publishable key y la secret key. La secret key es solo para el servidor; nunca la compartas ni uses el prefijo `NEXT_PUBLIC_`.
3. En una terminal interactiva, ejecuta `npm run setup:pin`. Escribe un PIN de cuatro dígitos; no se muestra mientras lo escribes. El asistente imprime `FMC_PIN_HASH` y `FMC_SESSION_SECRET`, no el PIN.
4. Completa `.env.local` con esas variables. No subas ese archivo al repositorio.
5. Ejecuta `npm run dev` y abre `http://localhost:3000`.

El PIN se valida en una ruta de servidor, su hash se compara con scrypt y cada dispositivo recibe una cookie `HttpOnly`, `SameSite=Lax` con duración de siete días. Se permiten cinco intentos por IP en una ventana de quince minutos. Un PIN de cuatro dígitos tiene poca entropía: úsalo solo para un espacio personal, no como protección de información sensible.

## Datos y seguridad

- El backend usa la secret key de Supabase solo desde módulos de servidor.
- Las tablas del esquema público tienen RLS y no conceden acceso directo a `anon` ni `authenticated`; las rutas de servidor validan la cookie y acotan las consultas al espacio compartido.
- Los resultados del torneo de prueba y los datos base se guardan en Supabase y se recuperan al abrir la app en otro dispositivo.
- El bucket `fmc-assets` es privado, limita las imágenes a 5 MiB y acepta PNG, JPEG y WebP.
- La migración `20261210163229_shared_workspace_and_match_persistence.sql` versiona el espacio compartido, los partidos, los límites de acceso y el bucket.

## Validaciones

`npm run lint`, `npm run typecheck` y `npm run build`.
