import { NextResponse } from "next/server";
import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { isAdminRole } from "@/lib/admin";
import { sendVerificationOtpEmail } from "@/lib/mailer";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookieStore = await cookies();
  const savedState = cookieStore.get("vv_oauth_state")?.value;
  cookieStore.delete("vv_oauth_state");

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret || !code || !state || state !== savedState) {
    return NextResponse.redirect(`${origin}/auth/signin?error=google_failed`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/auth/signin?error=google_failed`);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${origin}/auth/signin?error=google_failed`);
    }

    const profileRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );
    if (!profileRes.ok) {
      return NextResponse.redirect(`${origin}/auth/signin?error=google_failed`);
    }

    const profile = (await profileRes.json()) as {
      email?: string;
      name?: string;
      email_verified?: boolean;
    };
    if (!profile.email) {
      return NextResponse.redirect(`${origin}/auth/signin?error=google_failed`);
    }

    const email = profile.email.toLowerCase();
    const fullName = profile.name?.trim() || email.split("@")[0];

    const existing = await prisma.user.findUnique({ where: { email } });

    if (existing?.isRevoked) {
      return NextResponse.redirect(`${origin}/auth/signin?error=account_revoked`);
    }

    // Require 6-digit email OTP verification for new Google sign-ups or unverified accounts
    if (!existing || !existing.emailVerified) {
      if (!existing) {
        await prisma.user.create({
          data: {
            email,
            fullName,
            passwordHash: await hashPassword(
              crypto.randomBytes(24).toString("hex")
            ),
            emailVerified: false,
          },
        });
      }

      const code = crypto.randomInt(100000, 999999).toString();
      await prisma.verificationCode.deleteMany({ where: { email } });
      await prisma.verificationCode.create({
        data: {
          email,
          code,
          expiresAt: new Date(Date.now() + 10 * 60_000),
        },
      });

      const mail = await sendVerificationOtpEmail(email, fullName, code);

      const params = new URLSearchParams({
        verify: "1",
        email,
        delivered: mail.delivered ? "1" : "0",
        source: "google",
      });
      if (!mail.delivered) {
        params.set("stagingOtp", code);
      }

      return NextResponse.redirect(`${origin}/auth/signup?${params.toString()}`);
    }

    const sessionId = crypto.randomUUID();
    const user = await prisma.user.update({
      where: { id: existing.id },
      data: {
        activeSessionId: sessionId,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      sessionId,
    });

    const target = isAdminRole(user.role) ? "/admin" : "/library";
    return NextResponse.redirect(`${origin}${target}`);
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(`${origin}/auth/signin?error=google_failed`);
  }
}
