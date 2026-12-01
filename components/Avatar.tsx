import { initials } from "@/lib/matricula";

/** Foto circular de perfil; iniciales solo si no hay foto. */
export default function Avatar({ name, photoUrl, size = 64 }: { name: string; photoUrl: string | null; size?: number }) {
  if (photoUrl) {
    return <img src={photoUrl} alt={name} width={size} height={size}
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", border: "2px solid #2563eb" }} />;
  }
  return <div style={{ width: size, height: size, borderRadius: "50%", background: "#2563eb", color: "#fff",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontWeight: 700, fontSize: size * 0.35 }}>{initials(name)}</div>;
}
