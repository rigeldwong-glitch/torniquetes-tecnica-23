"use client";
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";

/**
 * Pantalla del torniquete (kiosk, Windows + Chrome).
 * El lector QR escribe el código pero NO manda Enter: se auto-captura.
 * - Ráfaga del lector (teclas muy rápidas): registra a los ~220 ms.
 * - Tecleo manual: registra a los ~650 ms sin actividad.
 * Después de cada registro limpia la casilla y devuelve el foco.
 * Enter / botón Registrar siguen como respaldo.
 * NO abre el torniquete: eso lo hace la RF de Dahua, aparte.
 */
export default function TurnstilePage() {
  const [turnstile, setTurnstile] = useState(1);
  const [code, setCode] = useState("");
  const [auto, setAuto] = useState(true);
  const [status, setStatus] = useState("Listo para escanear.");
  const [last, setLast] = useState<any>(null);
  const [dateStr, setDateStr] = useState("");
  const [timeStr, setTimeStr] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastKeyAt = useRef(0);
  const busy = useRef(false);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setDateStr(now.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
      setTimeStr(now.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    };
    updateClock();
    const t = setInterval(updateClock, 1000);
    // ?torniquete=2 en la URL fija el torniquete inicial (acceso directo kiosk por PC).
    const q = Number(new URLSearchParams(window.location.search).get("torniquete"));
    if (q >= 1 && q <= 4) setTurnstile(q);
    inputRef.current?.focus();
    return () => clearInterval(t);
  }, []);

  async function register(value: string) {
    const matricula = value.trim();
    if (!matricula || busy.current) return;
    busy.current = true;
    setStatus("Código detectado — registrando automáticamente…");
    try {
      const res = await fetch("/api/scan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matricula, turnstile }),
      });
      const data = await res.json();
      if (!res.ok) { setStatus(data.error || "Error al registrar."); return; }
      setLast(data);
      setStatus(`Registrado: ${data.movement.type.toUpperCase()} — ${data.student.name}`);
    } catch { setStatus("Error de red. Revisa la conexión e intenta de nuevo."); }
    finally {
      setCode("");
      busy.current = false;
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  function onChange(value: string) {
    setCode(value);
    if (!auto) return;
    const now = Date.now();
    const gap = now - lastKeyAt.current;
    lastKeyAt.current = now;
    if (timer.current) clearTimeout(timer.current);
    // Ráfaga del lector: teclas con <60 ms entre sí -> 220 ms.
    // Tecleo manual: 650 ms sin actividad.
    const delay = gap < 60 ? 220 : 650;
    timer.current = setTimeout(() => register(value), delay);
  }

  return (
    <div>
      <h1>Torniquete — Registro de asistencia</h1>
      <div style={{ textAlign: "center", margin: "12px 0 4px" }}>
        <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1 }}>{timeStr}</div>
        <div style={{ fontSize: 32, fontWeight: 700, textTransform: "capitalize", marginTop: 8 }}>{dateStr}</div>
      </div>
      <p style={{ textAlign: "center" }}>La RF de Dahua abre el torniquete; aquí solo se registra asistencia.</p>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <label>Torniquete: <select value={turnstile} onChange={(e) => { setTurnstile(Number(e.target.value)); setTimeout(() => inputRef.current?.focus(), 200); }}>
          {[1, 2, 3, 4].map((n) => <option key={n} value={n}>Torniquete {n}</option>)}
        </select></label>
        <label><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Registro automático sin Enter</label>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <input ref={inputRef} value={code} autoFocus autoComplete="off"
          placeholder="Escanea la credencial QR…"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { if (timer.current) clearTimeout(timer.current); register(code); } }}
          onBlur={() => { const ae = document.activeElement; if (ae && (ae.tagName === "SELECT" || ae.tagName === "BUTTON")) return; setTimeout(() => inputRef.current?.focus(), 100); }}
          style={{ width: "100%", fontSize: 22 }} />
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button onClick={() => register(code)}>Registrar</button>
          <button className="secondary" onClick={() => { setCode(""); inputRef.current?.focus(); }}>Limpiar</button>
        </div>
        <p>{status}</p>
      </div>

      {last && (
        <div className="card" style={{ marginTop: 16, borderLeft: `8px solid ${last.movement.type === "entrada" ? "#16a34a" : "#ea580c"}` }}>
          <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
            {/* Foto GRANDE de quien está pasando */}
            <Avatar name={last.student.name} photoUrl={last.student.photo_url} size={180} />
            <div>
              <div style={{ fontSize: 28, fontWeight: 800, color: last.movement.type === "entrada" ? "#16a34a" : "#ea580c" }}>
                {last.movement.type.toUpperCase()}
              </div>
              <div style={{ fontSize: 24, fontWeight: 700 }}>{last.student.name}</div>
              <div>Matrícula: <b>{last.student.matricula}</b> · Grupo: {last.student.group_name}</div>
              <div>Torniquete {last.movement.turnstile} · {new Date(last.movement.created_at).toLocaleTimeString("es-MX")}</div>
              <div>Tutor: {last.student.tutor?.name || "Sin tutor"} · Aviso Telegram: {last.notification?.status || "—"}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
