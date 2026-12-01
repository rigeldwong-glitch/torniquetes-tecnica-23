import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { mexicoCityDate, mexicoCityDayRange } from "@/lib/mexicoCity";

/**
 * GET /api/report?date=YYYY-MM-DD -> reporte diario.
 * Resumen: entraron, dentro ahora, ausentes. Detalle por alumno:
 * entrada, salida, estado. La fecha se interpreta en hora local
 * de la escuela (America/Mexico_City): se convierte el rango
 * del día a UTC antes de consultar, con Intl (no con un -6 h fijo).
 */
export async function GET(req: Request) {
  const date = new URL(req.url).searchParams.get("date") || mexicoCityDate();
  const db = supabaseAdmin();
  const { start, end } = mexicoCityDayRange(date);

  const { data: students } = await db.from("students").select("*, tutor:tutors(*)").eq("active", true).order("group_name").order("name");
  const { data: movements } = await db.from("movements")
    .select("*")
    .gte("created_at", start.toISOString())
    .lt("created_at", end.toISOString())
    .order("created_at");

  const rows = (students || []).map((s) => {
    const ms = (movements || []).filter((m) => m.student_id === s.id);
    const entrada = ms.find((m) => m.type === "entrada");
    const salida = ms.find((m) => m.type === "salida");
    return {
      ...s,
      entrada: entrada ? entrada.created_at : null,
      salida: salida ? salida.created_at : null,
      estado: entrada ? (salida ? "entrada y salida" : "dentro") : "ausente",
    };
  });
  return NextResponse.json({
    date,
    total: rows.length,
    entraron: rows.filter((r) => r.entrada).length,
    dentro: rows.filter((r) => r.entrada && !r.salida).length,
    ausentes: rows.filter((r) => !r.entrada).length,
    rows,
  });
}
