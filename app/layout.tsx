import Nav from "@/components/Nav";
import "./globals.css";

export const metadata = { title: "Control de Acceso Torniquetes", description: "Registro de asistencia por QR. La RF de Dahua abre el torniquete; el QR solo registra asistencia y avisa por Telegram." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f3f4f6", color: "#111827" }}>
        <Nav />
        <main style={{ maxWidth: 1100, margin: "0 auto", padding: 16 }}>{children}</main>
      </body>
    </html>
  );
}
