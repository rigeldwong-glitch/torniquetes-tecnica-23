"use client";
import { useEffect, useState } from "react";

/** Tutores: solo Telegram. Cada tarjeta muestra sus alumnos con parentesco por alumno. */
export default function TutoresPage() {
  const [tutors, setTutors] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [telegram, setTelegram] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const t = await fetch("/api/tutors").then((r) => r.json());
    setTutors(Array.isArray(t) ? t : []);
  }
  useEffect(() => { load(); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/tutors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, telegram }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg(data.error || "Error."); return; }
    setMsg(`Tutor guardado. Código de vinculación Telegram: ${data.link_code} — el tutor debe mandar /start ${data.link_code} al bot.`);
    setName(""); setTelegram(""); load();
  }

  return (
    <div>
      <h1>Tutores (solo Telegram)</h1>
      <p>El tutor se vincula mandando <b>/start &lt;código&gt;</b> al bot de Telegram. Sin ese paso, el aviso queda como <i>sin entregar</i> porque no hay chat_id.</p>
      <form onSubmit={save} className="card" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input placeholder="Nombre del tutor *" value={name} onChange={(e) => setName(e.target.value)} required />
        <input placeholder="Telegram (@usuario)" value={telegram} onChange={(e) => setTelegram(e.target.value)} />
        <button type="submit">+ Nuevo tutor</button>
      </form>
      {msg && <p>{msg}</p>}

      <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
        {tutors.map((t) => (
          <div key={t.id} className="card">
            <b>{t.name}</b> · Telegram: {t.telegram || "sin registrar"} · chat_id: {t.telegram_chat_id || "no vinculado"}
            <br />Código de vinculación: <b>{t.link_code}</b> · Enlace: https://t.me/&lt;tu_bot&gt;?start={t.link_code}
            <h3>Alumnos de los que es tutor ({t.students?.length || 0})</h3>
            {(t.students?.length || 0) === 0
              ? <p>Sin alumnos asignados.</p>
              : <ul>{t.students.map((s: any) => (
                  <li key={s.id}>{s.name} · {s.matricula} · Grupo {s.group_name} · Parentesco con este alumno: {s.tutor_relationship || "sin registrar"}</li>
                ))}</ul>}
            <button className="secondary" onClick={async () => { if (confirm(`¿Eliminar a ${t.name}?`)) { await fetch(`/api/tutors?id=${t.id}`, { method: "DELETE" }); load(); } }}>Eliminar</button>
          </div>
        ))}
      </div>
    </div>
  );
}
