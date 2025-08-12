# ParkEase

Sistema de gestión de parqueadero sin base de datos. Exporta recibos en PDF y permite impresión.
## Modo profesional — guía rápida

1. Instala dependencias (incluye Tailwind):
   ```bash
   npm install
   # si acabas de clonar y no tienes tailwind:
   npm install -D tailwindcss postcss autoprefixer
   ```

2. Ejecuta en desarrollo:
   ```bash
   npm run dev
   ```

3. ¿Qué hay de nuevo?
   - UI moderna con Tailwind (oscuro, tarjetas, badges).
   - Validación de placas y control de cupos por tipo.
   - Ticket PDF por vehículo (html2pdf.js), exportación CSV e impresión de tabla.
   - Dashboard con métricas (ingresos, entradas, salidas, cupos).
   - Panel **/admin** con filtros por fecha/estado y totales agregados.
   - Persistencia en `localStorage` (ideal para kiosco local).

> Nota: Si lo vas a desplegar (Vercel, Netlify), considera conectar una base de datos (Plan siguiente: Prisma + SQLite/PlanetScale/Supabase).

