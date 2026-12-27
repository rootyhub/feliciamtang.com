import { NextRequest, NextResponse } from "next/server";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

// The star pet posts its weekly totals here. The message is signed with a
// secret that only the star and the database know, and the database checks the
// signature (see pet_sync in supabase-pet-tracker.sql), so there is no key to
// keep in this file or in Vercel.
export async function POST(request: NextRequest) {
  const sign = request.headers.get("x-pet-sign") ?? "";
  const body = await request.text();
  if (!/^[0-9a-f]{64}$/i.test(sign) || body.length === 0 || body.length > 4000) {
    return NextResponse.json({ error: "bad message" }, { status: 400 });
  }
  if (!isSupabaseConfigured) {
    return NextResponse.json({ error: "no database" }, { status: 503 });
  }

  const { data, error } = await supabase.rpc("pet_sync", {
    p_body: body,
    p_sign: sign,
  });
  if (error) {
    console.error("pet-log:", error.message);
    return NextResponse.json({ error: "database problem" }, { status: 502 });
  }
  if (data !== "ok") {
    return NextResponse.json(
      { error: data },
      { status: data === "bad signature" ? 401 : 400 }
    );
  }
  return NextResponse.json({ ok: true });
}
