import "./globals.css";
export const metadata = {
  title: 'ParkEase - Control de Parqueadero',
  description: 'Entradas, salidas, tickets y totales con Next.js',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <head />
      <body>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        <div className="container py-8">
          {children}
        </div>
      </body>
    </html>
  )
}

