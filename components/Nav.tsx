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
    <nav style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", padding: "14px 16px", background: "#0f172a", borderBottom: "1px solid #1e293b" }}>
      <span style={{ color: "#f1f5f9", fontWeight: 800, marginRight: 12 }}>
        <span style={{ display: "block", fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", color: "#38bdf8" }}>Técnica 23</span>
        Control de Acceso
      </span>
      {LINKS.map((l) => {
        const active = path === l.href;
        return (
          <Link key={l.href} href={l.href}
            style={{
              color: active ? "#0f172a" : "#f1f5f9",
              background: active ? "#38bdf8" : "#1e293b",
              border: active ? "none" : "1px solid #334155",
              textDecoration: "none", fontWeight: active ? 700 : 400,
              padding: "7px 12px", borderRadius: 999,
            }}>
            {l.label}
          </Link>
        );
      })}
      <span style={{ marginLeft: "auto", background: "#16a34a", color: "#fff", fontSize: 13, fontWeight: 700, padding: "6px 12px", borderRadius: 999 }}>● En vivo</span>
    </nav>
  );
}
