/**
 * La matrícula ES el código QR, sin guiones ni espacios.
 * "2026-001" -> "2026001" · " 2026 001 " -> "2026001"
 */
export function normalizeMatricula(raw: string): string {
  return (raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/**
 * Siguiente matrícula secuencial: año actual + consecutivo de 3 dígitos.
 * Si la mayor existente es 2026008, la siguiente es 2026009.
 * `existing` son las matrículas ya guardadas (normalizadas).
 */
export function nextMatricula(existing: string[]): string {
  const year = new Date().getFullYear().toString();
  let max = 0;
  for (const m of existing) {
    const n = normalizeMatricula(m);
    if (n.startsWith(year)) {
      const seq = parseInt(n.slice(year.length), 10);
      if (!Number.isNaN(seq) && seq > max) max = seq;
    }
  }
  return `${year}${String(max + 1).padStart(3, "0")}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}
