import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { normalizeMatricula, nextMatricula } from "@/lib/matricula";

/** GET /api/students?next=1 -> siguiente matrícula disponible. */
export async function GET(req: Request) {
  const db = supabaseAdmin();
  const url = new URL(req.url);
  if (url.searchParams.get("next") === "1") {
    const { data } = await db.from("students").select("matricula");
    return NextResponse.json({ next: nextMatricula((data || []).map((s) => s.matricula)) });
  }
  const { data, error } = await db.from("students").select("*, tutor:tutors(*)").order("name");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

/**
 * POST /api/students — crea alumno. Si matricula viene vacía, se
 * genera automática. Si trae guiones/espacios, se normaliza.
 * Body: { name, group_name, matricula?, tutor_id?, tutor_relationship?, photo_url? }
 * Si viene newTutor { name, telegram, relationship } se crea el tutor inline.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const db = supabaseAdmin();
  let tutorId: string | null = body.tutor_id || null;

  if (body.newTutor?.name) {
    const link = normalizeMatricula(body.newTutor.name).slice(0, 6) +
      Math.random().toString(36).slice(2, 6).toUpperCase();
    const { data: t, error: tErr } = await db.from("tutors").insert({
      name: body.newTutor.name, telegram: body.newTutor.telegram || null, link_code: link,
    }).select("id").single();
    if (tErr) return NextResponse.json({ error: tErr.message }, { status: 500 });
    tutorId = t.id;
  }
  if (tutorId && !body.tutor_relationship) {
    return NextResponse.json({ error: "El parentesco con este alumno es obligatorio cuando hay tutor." }, { status: 400 });
  }
  let matricula = normalizeMatricula(String(body.matricula || ""));
  if (!matricula) {
    const { data } = await db.from("students").select("matricula");
    matricula = nextMatricula((data || []).map((s) => s.matricula));
  }
  const { data, error } = await db.from("students").insert({
    matricula, name: body.name, group_name: body.group_name || "",
    photo_url: body.photo_url || null, tutor_id: tutorId,
    tutor_relationship: tutorId ? body.tutor_relationship : null, active: true,
  }).select("*, tutor:tutors(*)").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}

/** PATCH /api/students { id, ...campos } — editar (no cambia la matrícula generada salvo que se pida). */
export async function PATCH(req: Request) {
  const body = await req.json().catch(() => ({}));
  const db = supabaseAdmin();
  const { id, matricula, ...rest } = body;
  if (!id) return NextResponse.json({ error: "Falta id." }, { status: 400 });
  const patch: Record<string, unknown> = { ...rest };
  if (matricula) patch.matricula = normalizeMatricula(matricula);
  const { data, error } = await db.from("students").update(patch).eq("id", id).select("*, tutor:tutors(*)").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

/** DELETE /api/students?id=... */
export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  const db = supabaseAdmin();
  const { error } = await db.from("students").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
