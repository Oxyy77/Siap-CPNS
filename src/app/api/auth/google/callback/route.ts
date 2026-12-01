import { NextResponse } from "next/server";
import { isGoogleOAuthConfigured, setSessionCookie } from "@/lib/auth";
import { withTransaction } from "@/lib/db";

export async function GET(request: Request) {
  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", request.url));
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL("/login?error=google_cancelled", request.url));
  }

  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_failed", request.url));
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userInfoRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_failed", request.url));
    }

    const profile = (await userInfoRes.json()) as {
      email?: string;
      name?: string;
      picture?: string;
    };
    if (!profile.email) {
      return NextResponse.redirect(new URL("/login?error=google_no_email", request.url));
    }

    const user = await withTransaction(async (client) => {
      const upsert = await client.query<{
        id: string;
        email: string;
        name: string | null;
        role: "USER" | "ADMIN";
      }>(
        `INSERT INTO users (email, name, avatar_url, email_verified_at)
         VALUES ($1, $2, $3, now())
         ON CONFLICT (email) DO UPDATE SET
           name = COALESCE(users.name, EXCLUDED.name),
           avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
           email_verified_at = COALESCE(users.email_verified_at, now()),
           updated_at = now()
         RETURNING id, email, name, role`,
        [profile.email!.toLowerCase(), profile.name ?? null, profile.picture ?? null]
      );
      const u = upsert.rows[0];
      await client.query(
        `INSERT INTO user_profiles (user_id, target_skor) VALUES ($1, 400) ON CONFLICT DO NOTHING`,
        [u.id]
      );
      return u;
    });

    await setSessionCookie(user);
    return NextResponse.redirect(new URL("/dashboard", request.url));
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(new URL("/login?error=google_failed", request.url));
  }
}

