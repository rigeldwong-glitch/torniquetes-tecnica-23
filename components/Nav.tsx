"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Torniquete" },
  { href: "/alumnos", label: "Alumnos" },
  { href: "/tutores", label: "Tutores" },
  { href: "/reporte", label: "Reporte" },
  { href: "/avisos", label: "Avisos" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: "12px 16px", background: "#111827" }}>
      <span style={{ color: "#fff", fontWeight: 700, marginRight: 12 }}>Control de Acceso Torniquetes</span>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href}
          style={{ color: path === l.href ? "#fbbf24" : "#e5e7eb", textDecoration: "none", fontWeight: path === l.href ? 700 : 400 }}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
