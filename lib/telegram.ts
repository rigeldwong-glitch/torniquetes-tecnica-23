/**
 * Envío real por Telegram Bot API. Token SOLO desde env var, nunca hardcodeado.
 * Si no hay token configurado (desarrollo), devuelve simulado para no romper el flujo.
 */
export interface TelegramResult {
  ok: boolean;
  simulated: boolean;
  chatId: string | null;
  error: string | null;
}

export function telegramMessage(
  tutorName: string,
  studentName: string,
  type: "entrada" | "salida",
  time: string,
  turnstile: number
): string {
  const accion = type === "entrada" ? "registró su entrada" : "registró su salida";
  return `Hola ${tutorName}, su hijo(a) ${studentName} ${accion} hoy a las ${time} por el torniquete ${turnstile}.`;
}

export async function sendTelegram(
  chatId: string | null,
  message: string
): Promise<TelegramResult> {
  if (!chatId) return { ok: false, simulated: false, chatId: null, error: "sin_telegram" };
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    // Sin token: no se inventa un envío. Se registra como simulado.
    return { ok: false, simulated: true, chatId, error: null };
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: message }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok === false) {
      return { ok: false, simulated: false, chatId, error: data?.description || `Telegram HTTP ${res.status}` };
    }
    return { ok: true, simulated: false, chatId, error: null };
  } catch (e) {
    return { ok: false, simulated: false, chatId, error: e instanceof Error ? e.message : "Error de red con Telegram" };
  }
}
