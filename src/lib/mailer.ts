import { getSiteSettings } from "./site-settings";

export async function sendVerificationOtpEmail(
  email: string,
  fullName: string,
  code: string
): Promise<{ delivered: boolean; provider: "resend" | "staging"; note?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      delivered: false,
      provider: "staging",
      note: "Email provider not configured in staging.",
    };
  }

  const settings = await getSiteSettings();
  const senderAddress = settings.otpEmailSenderAddress?.trim();
  const senderName = settings.otpEmailSenderName?.trim() || "HAHAHA Digital";
  const from = senderAddress
    ? `${senderName} <${senderAddress}>`
    : process.env.EMAIL_FROM || "HAHAHA Digital <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: `${code} — Kode Verifikasi Akun HAHAHA Digital`,
        html: `
          <div style="font-family:system-ui,-apple-system,sans-serif;max-width:480px;margin:0 auto;border:1px solid #e5e5e5;background:#ffffff;color:#121212;">
            <div style="background:#111111;color:#fdfdfd;padding:20px 24px;">
              <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#ff6228;font-weight:700;">HAHAHA DIGITAL VAULT</p>
              <h1 style="margin:6px 0 0;font-size:20px;text-transform:uppercase;">Verifikasi Email Kamu</h1>
            </div>
            <div style="padding:24px;">
              <p style="margin:0 0 12px;font-size:14px;">Halo <strong>${fullName}</strong>,</p>
              <p style="margin:0 0 18px;font-size:13px;color:#555555;line-height:1.5;">
                Masukkan kode OTP 6 digit berikut untuk mengaktifkan akun HAHAHA Digital kamu (berlaku 10 menit):
              </p>
              <div style="background:#f5f5f5;border:1px solid #dddddd;padding:16px;text-align:center;font-family:monospace;font-size:28px;font-weight:800;letter-spacing:8px;color:#000000;">
                ${code}
              </div>
              <p style="margin:18px 0 0;font-size:11px;color:#888888;">
                Jika kamu tidak merasa mendaftar di HAHAHA Digital, abaikan email ini.
              </p>
            </div>
          </div>
        `,
      }),
    });

    if (res.ok) {
      return { delivered: true, provider: "resend" };
    }
    const errText = await res.text().catch(() => "");
    console.warn(
      `[mailer] Resend returned ${res.status}; falling back to staging OTP preview.`,
      errText.slice(0, 200)
    );
    return {
      delivered: false,
      provider: "staging",
      note: "Fallback to staging OTP preview.",
    };
  } catch (err) {
    console.warn("[mailer] Resend request failed; falling back to staging OTP preview.", err);
    return {
      delivered: false,
      provider: "staging",
      note: "Fallback to staging OTP preview.",
    };
  }
}
