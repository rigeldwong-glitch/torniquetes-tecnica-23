"use client";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import QRCodeImage from "@/components/QRCodeImage";
import { PARENTESCOS } from "@/lib/types";
import { normalizeMatricula } from "@/lib/matricula";

export default function AlumnosPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [tutors, setTutors] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showCreds, setShowCreds] = useState(false);
  const [credStudent, setCredStudent] = useState<any>(null);
  // Formulario
  const [name, setName] = useState("");
  const [groupName, setGroupName] = useState("");
  const [matricula, setMatricula] = useState("");
  const [tutorMode, setTutorMode] = useState<"elegir" | "nuevo" | "ninguno">("elegir");
  const [tutorId, setTutorId] = useState("");
  const [tutorSearch, setTutorSearch] = useState("");
  const [newTutorName, setNewTutorName] = useState("");
  const [newTutorTelegram, setNewTutorTelegram] = useState("");
  const [relationship, setRelationship] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const [s, t] = await Promise.all([
      fetch("/api/students").then((r) => r.json()),
      fetch("/api/tutors").then((r) => r.json()),
    ]);
    setStudents(Array.isArray(s) ? s : []);
    setTutors(Array.isArray(t) ? t : []);
  }
  useEffect(() => { load(); }, []);

  async function openForm() {
    setShowForm(true);
    const next = await fetch("/api/students?next=1").then((r) => r.json()).catch(() => ({}));
    if (next.next) setMatricula(next.next); // matrícula automática
  }
  function genMatricula() {
    fetch("/api/students?next=1").then((r) => r.json()).then((d) => d.next && setMatricula(d.next));
  }

  async function uploadPhoto(file: File): Promise<string | null> {
    // Sube a Supabase Storage (bucket fotos-alumnos) vía API con service role.
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/students/photo", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    return res.ok ? data.url : null;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    let photoUrl: string | null = null;
    if (photoFile) photoUrl = await uploadPhoto(photoFile);
    const body: any = {
      name, group_name: groupName,
      matricula: matricula.trim() ? normalizeMatricula(matricula) : "",
      tutor_id: tutorMode === "elegir" ? tutorId || null : null,
      tutor_relationship: tutorMode !== "ninguno" ? relationship : null,
      photo_url: photoUrl,
    };
    if (tutorMode === "nuevo") body.newTutor = { name: newTutorName, telegram: newTutorTelegram };
    const res = await fetch("/api/students", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg(data.error || "Error al guardar."); return; }
    setMsg(`Alumno guardado. Matrícula (QR): ${data.matricula}`);
    setShowForm(false); setName(""); setGroupName(""); setMatricula(""); setTutorId(""); setRelationship(""); setNewTutorName(""); setNewTutorTelegram(""); setPhotoFile(null); setPhotoPreview("");
    load();
  }

  const filtered = students.filter((s) =>
    (s.name + s.matricula + s.group_name).toLowerCase().includes(search.toLowerCase()));
  const tutorFiltered = tutors.filter((t) =>
    (t.name + (t.telegram || "")).toLowerCase().includes(tutorSearch.toLowerCase()));

  return (
    <div>
      <h1>Alumnos</h1>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input placeholder="Buscar por nombre, matrícula o grupo…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1 }} />
        <button onClick={openForm}>+ Nuevo alumno</button>
        <button className="secondary" onClick={() => setShowCreds(!showCreds)}>Credenciales QR</button>
      </div>
      {msg && <p>{msg}</p>}

      {showForm && (
        <form onSubmit={save} className="card" style={{ marginTop: 16 }}>
          <h2>Nuevo alumno</h2>
          <div style={{ display: "grid", gap: 10 }}>
            <input placeholder="Nombre completo *" value={name} onChange={(e) => setName(e.target.value)} required />
            <input placeholder="Grupo (p. ej. 1°A) *" value={groupName} onChange={(e) => setGroupName(e.target.value)} required />
            <div style={{ display: "flex", gap: 8 }}>
              <input placeholder="Matrícula (se genera sola)" value={matricula}
                onChange={(e) => setMatricula(normalizeMatricula(e.target.value))} style={{ flex: 1 }} />
              <button type="button" className="secondary" onClick={genMatricula}>Generar</button>
            </div>
            {matricula && <div><QRCodeImage value={matricula} size={120} /><div>QR = matrícula: {matricula}</div></div>}

            <div>
              <b>Foto del alumno</b>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
                {photoPreview ? <img src={photoPreview} alt="Vista previa" width={80} height={80} style={{ borderRadius: "50%", objectFit: "cover" }} /> : <span>Sin foto (se verán las iniciales).</span>}
                <input type="file" accept="image/jpeg,image/png" onChange={(e) => {
                  const f = e.target.files?.[0]; if (!f) return;
                  setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f));
                }} />
              </div>
            </div>

            <div>
              <b>Tutor</b>
              <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                <button type="button" className={tutorMode === "elegir" ? "" : "secondary"} onClick={() => setTutorMode("elegir")}>Elegir tutor ya registrado</button>
                <button type="button" className={tutorMode === "nuevo" ? "" : "secondary"} onClick={() => setTutorMode("nuevo")}>+ Registrar tutor nuevo aquí</button>
                <button type="button" className={tutorMode === "ninguno" ? "" : "secondary"} onClick={() => setTutorMode("ninguno")}>Sin tutor</button>
              </div>
              {tutorMode === "elegir" && (
                <div style={{ marginTop: 8, display: "grid", gap: 8 }}>
                  <input placeholder="Buscar tutor por nombre o Telegram…" value={tutorSearch} onChange={(e) => setTutorSearch(e.target.value)} />
                  <select value={tutorId} onChange={(e) => setTutorId(e.target.value)}>
                    <option value="">Selecciona un tutor…</option>
                    {tutorFiltered.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {t.telegram || "sin Telegram"} — {t.students?.length || 0} alumno(s) a su cargo
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {tutorMode === "nuevo" && (
                <div style={{ marginTop: 8, display: "grid", gap: 8 }}>
                  <input placeholder="Nombre del tutor *" value={newTutorName} onChange={(e) => setNewTutorName(e.target.value)} required />
                  <input placeholder="Telegram del tutor (@usuario)" value={newTutorTelegram} onChange={(e) => setNewTutorTelegram(e.target.value)} />
                </div>
              )}
              {tutorMode !== "ninguno" && (
                <select value={relationship} onChange={(e) => setRelationship(e.target.value)} required>
                  <option value="">Parentesco de este tutor con ESTE alumno *</option>
                  {PARENTESCOS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              )}
              <p style={{ color: "#6b7280" }}>El parentesco es por alumno: el mismo tutor puede ser Madre de uno y Tía de otro.</p>
            </div>
            <button type="submit">{tutorMode === "nuevo" ? "Registrar alumno y tutor" : "Guardar alumno"}</button>
          </div>
        </form>
      )}

      {showCreds && (
        <div className="card" style={{ marginTop: 16 }}>
          <h2>Credenciales QR (para imprimir y plastificar)</h2>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {filtered.map((s) => (
              <div key={s.id} style={{ border: "1px solid #d1d5db", borderRadius: 12, padding: 12, textAlign: "center", width: 200 }}>
                <Avatar name={s.name} photoUrl={s.photo_url} size={64} />
                <div><b>{s.name}</b></div><div>{s.group_name}</div>
                <QRCodeImage value={s.matricula} size={140} />
                <div>{s.matricula}</div>
              </div>
            ))}
          </div>
          <button className="secondary" onClick={() => window.print()} style={{ marginTop: 12 }}>Imprimir credenciales</button>
        </div>
      )}

      <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
        {filtered.map((s) => (
          <div key={s.id} className="card" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <Avatar name={s.name} photoUrl={s.photo_url} size={64} />
            <div style={{ flex: 1 }}>
              <b>{s.name}</b> · {s.matricula} · Grupo {s.group_name}<br />
              Tutor: {s.tutor ? `${s.tutor.name} (${s.tutor_relationship || "—"})` : "Sin tutor"}
              {s.tutor?.telegram ? ` · Telegram ${s.tutor.telegram}` : ""}
              <br />Parentesco con este alumno: {s.tutor_relationship || "—"}
            </div>
            <QRCodeImage value={s.matricula} size={72} />
            <button className="secondary" onClick={() => setCredStudent(s)}>Credencial</button>
            <button className="secondary" onClick={async () => { if (confirm(`¿Eliminar a ${s.name}?`)) { await fetch(`/api/students?id=${s.id}`, { method: "DELETE" }); load(); } }}>Eliminar</button>
          </div>
        ))}
      </div>

      {credStudent && (
        <div className="card" style={{ marginTop: 16, textAlign: "center" }}>
          <h2>Credencial</h2>
          <Avatar name={credStudent.name} photoUrl={credStudent.photo_url} size={96} />
          <div><b>{credStudent.name}</b></div><div>Grupo {credStudent.group_name}</div>
          <QRCodeImage value={credStudent.matricula} size={200} />
          <div style={{ fontSize: 20, fontWeight: 700 }}>{credStudent.matricula}</div>
          <button className="secondary" onClick={() => setCredStudent(null)}>Cerrar</button>
        </div>
      )}
    </div>
  );
}
