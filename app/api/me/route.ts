import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getMeSnapshot, homeState } from "@/lib/me";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const snap = await getMeSnapshot(session.user.id);
  return NextResponse.json({ ...snap, state: homeState(snap) });
}
