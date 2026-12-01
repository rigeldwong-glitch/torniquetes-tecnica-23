import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

/**
 * POST /api/students/photo — sube foto JPEG/PNG a Supabase Storage
 * (bucket "fotos-alumnos", público) y devuelve su URL pública.
 * Body: FormData con campo "file".
 */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file") as File | null;
  if (!file || file.size === 0) return NextResponse.json({ error: "Falta la foto." }, { status: 400 });
  if (!["image/jpeg", "image/png"].includes(file.type)) {
    return NextResponse.json({ error: "La foto debe ser JPEG o PNG." }, { status: 400 });
  }
  const db = supabaseAdmin();
  const ext = file.type === "image/png" ? "png" : "jpg";
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await db.storage.from("fotos-alumnos").upload(path, file, { contentType: file.type });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data } = db.storage.from("fotos-alumnos").getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl, path });
}
