import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { normalizeMatricula } from "@/lib/matricula";

/** GET /api/tutors -> tutores con su lista de alumnos (y parentesco por alumno). */
export async function GET() {
  const db = supabaseAdmin();
  const { data: tutors, error } = await db.from("tutors").select("*").order("name");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data: students } = await db.from("students").select("*").order("name");
  return NextResponse.json((tutors || []).map((t) => ({
    ...t,
    students: (students || []).filter((s) => s.tutor_id === t.id),
  })));
}

/** POST /api/tutors { name, telegram } — el parentesco NO va aquí: es por alumno. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!body.name) return NextResponse.json({ error: "Falta el nombre del tutor." }, { status: 400 });
  const db = supabaseAdmin();
  const link = normalizeMatricula(body.name).slice(0, 6) +
    Math.random().toString(36).slice(2, 6).toUpperCase();
  const { data, error } = await db.from("tutors").insert({
    name: body.name, telegram: body.telegram || null, link_code: link,
  }).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}

/** PATCH /api/tutors { id, name?, telegram? } */
export async function PATCH(req: Request) {
  const body = await req.json().catch(() => ({}));
  const db = supabaseAdmin();
  const { data, error } = await db.from("tutors").update({
    ...(body.name ? { name: body.name } : {}),
    telegram: body.telegram ?? undefined,
  }).eq("id", body.id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

/** DELETE /api/tutors?id=... */
export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  const db = supabaseAdmin();
  const { error } = await db.from("tutors").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
