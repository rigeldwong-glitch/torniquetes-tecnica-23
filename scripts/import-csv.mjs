# Importación masiva de alumnos desde CSV
#
# Uso (con las variables de entorno de .env.local cargadas):
#   node --env-file=.env.local scripts/import-csv.mjs scripts/plantilla-alumnos.csv
#
# Columnas del CSV (primera fila = encabezado):
#   matricula,nombre,grupo,foto_url,nombre_tutor,telegram_tutor,parentesco
# - matricula: opcional. Si viene vacía se genera automática (año + consecutivo).
#   Si trae guiones/espacios se normaliza (2026-001 -> 2026001).
# - parentesco: por alumno (Madre, Padre, Abuela, Abuelo, Tía, Tío,
#   Hermana, Hermano, Otro). Obligatorio si hay tutor.
# - telegram_tutor: @usuario de Telegram del tutor. El chat_id se llena
#   después, cuando el tutor manda /start al bot (ver README).
# - Un mismo tutor (mismo nombre + mismo Telegram) se reutiliza para
#   varios alumnos: no se duplica.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const file = process.argv[2];
if (!file) { console.error("Uso: node scripts/import-csv.mjs <archivo.csv>"); process.exit(1); }

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

const normalize = (s) => (s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const lines = readFileSync(file, "utf8").trim().split(/\r?\n/);
const header = lines[0].split(",").map((h) => h.trim());
const rows = lines.slice(1).map((l) => {
  const cols = l.split(",").map((c) => c.trim());
  const o = {}; header.forEach((h, i) => (o[h] = cols[i] || ""));
  return o;
});

const { data: existing } = await supabase.from("students").select("matricula");
const taken = new Set((existing || []).map((s) => normalize(s.matricula)));
const year = new Date().getFullYear().toString();
let seq = 0;
for (const m of taken) if (m.startsWith(year)) seq = Math.max(seq, parseInt(m.slice(4), 10) || 0);

const tutorCache = new Map();
async function tutorId(name, telegram) {
  if (!name) return null;
  const key = `${name}|${telegram}`;
  if (tutorCache.has(key)) return tutorCache.get(key);
  const { data } = await supabase.from("tutors").select("id").eq("name", name).limit(1).maybeSingle();
  let id = data?.id;
  if (!id) {
    const link = normalize(name).slice(0, 6) + Math.random().toString(36).slice(2, 6).toUpperCase();
    const { data: created, error } = await supabase.from("tutors")
      .insert({ name, telegram: telegram || null, link_code: link }).select("id").single();
    if (error) throw error;
    id = created.id;
  }
  tutorCache.set(key, id);
  return id;
}

let ok = 0;
for (const r of rows) {
  let matricula = normalize(r.matricula);
  if (!matricula) { seq += 1; matricula = `${year}${String(seq).padStart(3, "0")}`; }
  if (taken.has(matricula)) { console.log(`Omitido (duplicado): ${matricula} ${r.nombre}`); continue; }
  const tid = await tutorId(r.nombre_tutor, r.telegram_tutor);
  const { error } = await supabase.from("students").insert({
    matricula, name: r.nombre, group_name: r.grupo,
    photo_url: r.foto_url || null, tutor_id: tid,
    tutor_relationship: r.parentesco || null, active: true,
  });
  if (error) { console.error(`Error ${matricula}:`, error.message); continue; }
  taken.add(matricula); ok += 1;
}
console.log(`Importados: ${ok} de ${rows.length}`);
