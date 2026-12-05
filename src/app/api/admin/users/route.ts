import { NextResponse } from "next/server";
import { getSessionUser, listUsers } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getSessionUser();
  if (!admin) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }
  if (!admin.isAdmin) {
    return NextResponse.json(
      { error: "Réservé aux administrateurs." },
      { status: 403 }
    );
  }
  return NextResponse.json({ users: listUsers() });
}
