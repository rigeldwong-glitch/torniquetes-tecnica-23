"use client";
import { useEffect, useState } from "react";

function toCsv(rows: any[]): string {
  const head = ["matricula", "nombre", "grupo", "entrada", "salida", "estado", "tutor", "parentesco"];
  const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [head.join(",")].concat(rows.map((r) =>
    [r.matricula, r.name, r.group_name,
     r.entrada ? new Date(r.entrada).toLocaleTimeString("es-MX") : "",
     r.salida ? new Date(r.salida).toLocaleTimeString("es-MX") : "",
     r.estado, r.tutor?.name || "", r.tutor_relationship || ""].map(esc).join(",")));
  return lines.join("\n");
}

export default function ReportePage() {
  // Fecha de hoy en hora de la escuela, no la fecha UTC del navegador.
  const [date, setDate] = useState(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()));
  const [group, setGroup] = useState("todos");
  const [report, setReport] = useState<any>(null);

  async function load(d: string) {
    const r = await fetch(`/api/report?date=${d}`).then((res) => res.json());
    setReport(r);
  }
  useEffect(() => { load(date); }, [date]);

  const rows = (report?.rows || []).filter((r: any) => group === "todos" || r.group_name === group);
  const groups = [...new Set((report?.rows || []).map((r: any) => r.group_name))];

  return (
    <div>
      <h1>Reporte diario de asistencias</h1>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="todos">Todos los grupos</option>
          {groups.map((g: any) => <option key={g} value={g}>{g}</option>)}
        </select>
        <button onClick={() => {
          const blob = new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob); a.download = `asistencia-${date}.csv`; a.click();
        }}>Exportar CSV (Excel)</button>
      </div>
      {report && (
        <p>Fecha {report.date} · Total {report.total} · Entraron {report.entraron} · Dentro ahora {report.dentro} · Ausentes {report.ausentes}</p>
      )}
      <div className="card" style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th align="left">Matrícula</th><th align="left">Alumno</th><th align="left">Grupo</th><th align="left">Entrada</th><th align="left">Salida</th><th align="left">Estado</th></tr></thead>
          <tbody>{rows.map((r: any) => (
            <tr key={r.id} style={{ borderTop: "1px solid #e5e7eb" }}>
              <td>{r.matricula}</td><td>{r.name}</td><td>{r.group_name}</td>
              <td>{r.entrada ? new Date(r.entrada).toLocaleTimeString("es-MX") : "—"}</td>
              <td>{r.salida ? new Date(r.salida).toLocaleTimeString("es-MX") : "—"}</td>
              <td>{r.estado}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
