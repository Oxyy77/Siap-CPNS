import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/ratelimit";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  email: z.string().trim().email("Format email tidak valid").toLowerCase(),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(72),
  consentPdp: z.literal(true, {
    errorMap: () => ({
      message: "Persetujuan privasi UU PDP wajib dicentang sebelum mendaftar.",
    }),
  }),
});

export async function POST(request: Request) {
  try {
    const rl = await checkRateLimit({
      bucket: "auth:register",
      key: getClientIp(request),
      limit: 5,
      windowMs: 15 * 60_000,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(
        rl,
        "Terlalu banyak permintaan pendaftaran dari IP ini. Coba lagi nanti."
      );
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid" },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;
    const passwordHash = hashPassword(password);

    const user = await withTransaction(async (client) => {
      const dup = await client.query(
        `SELECT id FROM users WHERE email = $1 LIMIT 1`,
        [email]
      );
      if ((dup.rowCount ?? 0) > 0) {
        throw new Error("EMAIL_EXISTS");
      }

      const inserted = await client.query<{
        id: string;
        email: string;
        name: string;
        role: "USER" | "ADMIN";
      }>(
        `INSERT INTO users (email, name, role, password_hash)
         VALUES ($1, $2, 'USER', $3)
         RETURNING id, email, name, role`,
        [email, name, passwordHash]
      );
      const u = inserted.rows[0];

      await client.query(
        `INSERT INTO user_profiles (user_id, target_skor)
         VALUES ($1, 400)
         ON CONFLICT (user_id) DO NOTHING`,
        [u.id]
      );
      return u;
    });

    await setSessionCookie(user);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "Email ini sudah terdaftar. Silakan masuk menggunakan akunmu." },
        { status: 409 }
      );
    }
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Gagal membuat akun baru." },
      { status: 500 }
    );
  }
}

