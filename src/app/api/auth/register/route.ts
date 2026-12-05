import { NextRequest, NextResponse } from "next/server";
import {
  ensureBootstrapAdmin,
  registerUser,
  setSessionCookie,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    ensureBootstrapAdmin();
    const body = (await req.json()) as {
      username?: string;
      email?: string;
      password?: string;
    };

    if (!body.username || !body.password) {
      return NextResponse.json(
        { error: "Nom d'utilisateur et mot de passe requis." },
        { status: 400 }
      );
    }

    const { user, token } = registerUser({
      username: body.username,
      email: body.email,
      password: body.password,
    });

    const res = NextResponse.json({ user }, { status: 201 });
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Impossible de créer le compte.",
      },
      { status: 400 }
    );
  }
}
