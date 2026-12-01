"use client";
import { useEffect, useState } from "react";

/** Avisos: solo Telegram. Muestra canal, estado y mensaje exacto. */
export default function AvisosPage() {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => {
    fetch("/api/notifications").then((r) => r.json()).then((d) => setItems(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);
  return (
    <div>
      <h1>Avisos a tutores (Telegram)</h1>
      <p>Estados: telegram_enviado (llegó), telegram_simulado (sin TELEGRAM_BOT_TOKEN configurado), sin_telegram (el tutor no tiene Telegram), sin_entregar (Telegram lo rechazó, ver error).</p>
      <div style={{ display: "grid", gap: 12 }}>
        {items.map((n) => (
          <div key={n.id} className="card">
            <b>{n.student?.name || n.student_id}</b> · {new Date(n.created_at).toLocaleString("es-MX")}
            <br />Canal: Telegram · Estado: <b>{n.status}</b>
            {n.tutor && <><br />Tutor: {n.tutor.name} ({n.tutor.telegram || "sin Telegram"})</>}
            <br /><i>{n.message}</i>
            {n.error && <><br /><span style={{ color: "#b91c1c" }}>Error: {n.error}</span></>}
          </div>
        ))}
        {items.length === 0 && <p>Sin avisos todavía. Escanea una credencial en el torniquete.</p>}
      </div>
    </div>
  );
}
