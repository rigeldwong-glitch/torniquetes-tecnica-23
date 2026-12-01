import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { normalizeMatricula } from "@/lib/matricula";
import { sendTelegram, telegramMessage } from "@/lib/telegram";
import {
  mexicoCityDate,
  mexicoCityDayRange,
  mexicoCityTime,
} from "@/lib/mexicoCity";

/**
 * POST /api/scan { matricula, turnstile }
 * El lector QR escribe el código sin Enter: el cliente ya lo
 * auto-captura. Aquí solo se registra. Entrada/salida alterna
 * automáticamente según el último movimiento del día.
 * NO controla el torniquete: la RF de Dahua lo abre aparte.
 */
export async function POST(req: Request) {
  const { matricula: raw, turnstile } = await req.json().catch(() => ({}));
  const matricula = normalizeMatricula(String(raw || ""));
  const torniquete = Number(turnstile) >= 1 && Number(turnstile) <= 4 ? Number(turnstile) : 1;
  if (!matricula) return NextResponse.json({ error: "Falta la matrícula." }, { status: 400 });

  const db = supabaseAdmin();
  const { data: student, error } = await db
    .from("students")
    .select("*, tutor:tutors(*)")
    .eq("matricula", matricula)
    .eq("active", true)
    .maybeSingle();
  if (error || !student) return NextResponse.json({ error: "Alumno no encontrado o inactivo." }, { status: 404 });

  // Último movimiento de HOY en hora local de la escuela
  // (America/Mexico_City). Antes se usaba la fecha UTC del servidor,
  // así que un escaneo cerca de la medianoche se clasificaba mal.
  const today = mexicoCityDate();
  const { start } = mexicoCityDayRange(today);
  const { data: last } = await db
    .from("movements")
    .select("*")
    .eq("student_id", student.id)
    .gte("created_at", start.toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const type = last?.type === "entrada" ? "salida" : "entrada";

  const { data: movement, error: mErr } = await db
    .from("movements")
    .insert({ student_id: student.id, turnstile: torniquete, type })
    .select("*")
    .single();
  if (mErr) return NextResponse.json({ error: mErr.message }, { status: 500 });

  // Aviso SOLO por Telegram.
  const tutor = (student as any).tutor ?? null;
  const time = mexicoCityTime(new Date(movement.created_at));
  let status: string = "sin_telegram";
  let message = "";
  let telegramError: string | null = null;
  if (tutor) {
    message = telegramMessage(tutor.name, student.name, type, time, torniquete);
    const r = await sendTelegram(tutor.telegram_chat_id ?? null, message);
    if (r.simulated) status = "telegram_simulado";
    else if (r.ok) status = "telegram_enviado";
    else if (r.error === "sin_telegram") status = "sin_telegram";
    else { status = "sin_entregar"; telegramError = r.error; }
  }
  const { data: notification } = await db.from("notifications").insert({
    student_id: student.id, tutor_id: tutor?.id ?? null, channel: "telegram",
    status, message, telegram_chat_id: tutor?.telegram_chat_id ?? null, error: telegramError,
  }).select("*").single();

  return NextResponse.json({ student, movement, notification });
}
