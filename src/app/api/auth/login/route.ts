import { NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/ratelimit";
import type { UserRole } from "@/lib/types";

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid").toLowerCase(),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
});

export async function POST(request: Request) {
  try {
    const rl = await checkRateLimit({
      bucket: "auth:login",
      key: getClientIp(request),
      limit: 10,
      windowMs: 10 * 60_000,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(
        rl,
        "Terlalu banyak percobaan masuk. Tunggu beberapa menit sebelum mencoba lagi."
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Input tidak valid" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const res = await query<{
      id: string;
      email: string;
      name: string | null;
      role: UserRole;
      password_hash: string | null;
    }>(
      `SELECT id, email, name, role, password_hash FROM users WHERE email = $1 LIMIT 1`,
      [email]
    );

    if (res.rowCount === 0) {
      return NextResponse.json(
        { error: "Email atau kata sandi tidak cocok." },
        { status: 401 }
      );
    }

    const user = res.rows[0];
    if (!verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        { error: "Email atau kata sandi tidak cocok." },
        { status: 401 }
      );
    }

    await setSessionCookie({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses login." },
      { status: 500 }
    );
  }
}

