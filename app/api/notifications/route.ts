import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

/** GET /api/notifications -> últimos 100 avisos con alumno y tutor. */
export async function GET() {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("notifications")
    .select("*, student:students(*), tutor:tutors(*)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
