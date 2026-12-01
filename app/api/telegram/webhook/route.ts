import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { normalizeMatricula } from "@/lib/matricula";

/**
 * Webhook de Telegram (POST /api/telegram/webhook).
 * Configurar en BotFather / setWebhook con:
 *   https://<tu-app>.vercel.app/api/telegram/webhook
 *
 * Flujo de vinculación:
 *  1. El tutor abre el bot y manda:  /start <link_code>  o  /start <matrícula>
 *     (el link_code está en la tarjeta del tutor; también se le puede
 *     mandar un enlace https://t.me/<bot>?start=<link_code>)
 *  2. Aquí se guarda telegram_chat_id en ese tutor.
 *  3. Desde entonces, cada escaneo le llega por Telegram.
 *
 * Nota: Telegram exige responder rápido; se responde 200 y se
 * procesa el mensaje. El secreto del webhook (opcional) se puede
 * validar con el header X-Telegram-Bot-Api-Secret-Token.
 */
export async function POST(req: Request) {
  const update = await req.json().catch(() => ({}));
  const msg = update?.message;
  const text: string = String(msg?.text || "");
  const chatId: string | undefined = msg?.chat?.id ? String(msg.chat.id) : undefined;
  if (!msg || !chatId || !text.startsWith("/start")) {
    return NextResponse.json({ ok: true });
  }
  const arg = text.replace("/start", "").trim();
  const db = supabaseAdmin();

  // 1) Por link_code del tutor.
  let tutor = null;
  if (arg) {
    const { data } = await db.from("tutors").select("*").eq("link_code", arg).maybeSingle();
    tutor = data;
  }
  // 2) Por matrícula de un alumno: vincula a SU tutor.
  if (!tutor && arg) {
    const matricula = normalizeMatricula(arg);
    const { data: student } = await db.from("students")
      .select("tutor_id").eq("matricula", matricula).maybeSingle();
    if (student?.tutor_id) {
      const { data } = await db.from("tutors").select("*").eq("id", student.tutor_id).maybeSingle();
      tutor = data;
    }
  }
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const reply = async (t: string) => {
    if (!token) return;
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: t }),
    }).catch(() => {});
  };
  if (!tutor) {
    await reply("No encontré ese código. Pide en la escuela tu código de vinculación y manda /start <código>, por ejemplo /start MARIA1.");
    return NextResponse.json({ ok: true });
  }
  await db.from("tutors").update({ telegram_chat_id: chatId }).eq("id", tutor.id);
  await reply(`Listo, ${tutor.name}: ya quedaste vinculado(a). A partir de ahora te llegarán aquí los avisos de entrada y salida de tus hijos.`);
  return NextResponse.json({ ok: true });
}
