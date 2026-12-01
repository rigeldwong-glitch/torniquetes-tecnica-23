/**
 * Fecha y hora de la escuela: America/Mexico_City.
 *
 * No usar `new Date().toISOString().slice(0, 10)` ni un desplazamiento
 * fijo de -6 h en el servidor: Vercel corre en UTC, así que cerca de
 * la medianoche un registro se clasificaba en el día equivocado y la
 * hora del aviso a Telegram salía 6 h corrida. Todo pasa por Intl con
 * la zona horaria explícita, así que un cambio futuro de horario en
 * México no rompe el reporte ni la alternancia entrada/salida.
 */
export const SCHOOL_TIME_ZONE = "America/Mexico_City";

/** Fecha local (YYYY-MM-DD) de la escuela para un instante dado. */
export function mexicoCityDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SCHOOL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Hora local HH:MM de la escuela para un instante dado. */
export function mexicoCityTime(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: SCHOOL_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function tzOffsetMs(utcDate: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: SCHOOL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(utcDate);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value);
  const wallAsUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second")
  );
  return wallAsUtc - utcDate.getTime();
}

/** Convierte una hora local (YYYY-MM-DD + HH:MM) a instante UTC. */
function zonedTimeToUtc(dateStr: string, timeStr: string): Date {
  const guess = Date.parse(`${dateStr}T${timeStr}:00Z`);
  const offset = tzOffsetMs(new Date(guess));
  let utc = guess - offset;
  // Segunda pasada por si la primera cae sobre un cambio de horario.
  const offset2 = tzOffsetMs(new Date(utc));
  if (offset2 !== offset) utc = guess - offset2;
  return new Date(utc);
}

/**
 * Rango UTC [inicio, fin) del día local indicado.
 * Ej.: 2026-12-01 en CDMX -> 2026-12-01T06:00:00Z a 2026-12-02T06:00:00Z.
 */
export function mexicoCityDayRange(dateStr: string): {
  start: Date;
  end: Date;
} {
  const start = zonedTimeToUtc(dateStr, "00:00");
  const next = new Date(`${dateStr}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const nextStr = next.toISOString().slice(0, 10);
  const end = zonedTimeToUtc(nextStr, "00:00");
  return { start, end };
}
