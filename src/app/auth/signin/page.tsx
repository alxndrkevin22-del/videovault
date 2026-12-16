"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Lock, Mail, Phone, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppContext";
import { PhoneOtpStagingModal } from "@/components/PhoneOtpStagingModal";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthError = searchParams.get("error");
  const { refreshAuth } = useApp();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  // Inline OTP verification if signing in with an unverified account
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [stagingOtp, setStagingOtp] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(
    oauthError === "google_not_configured"
      ? "Google Login belum dikonfigurasi di Vercel (`GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`). Gunakan login Email / No. HP di bawah."
      : oauthError === "google_failed"
      ? "Login Google gagal atau dibatalkan. Silakan coba lagi."
      : null
  );
  const [loading, setLoading] = useState(false);
  const [showPhoneOtpModal, setShowPhoneOtpModal] = useState(false);

  const redirectAfterLogin = (role?: string) => {
    const nextParam = searchParams.get("next");
    if (nextParam) return nextParam;
    if (role && ["ADMIN", "ADMIN_EDITOR", "ADMIN_VIEWER"].includes(role)) {
      return "/admin";
    }
    return "/library";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requiresVerification && data.email) {
          setVerifyEmail(data.email);
          setStagingOtp(data.stagingOtp || null);
        }
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      await refreshAuth();
      router.push(redirectAfterLogin(data.user?.role));
      router.refresh();
    } catch {
      setError("Unable to reach server. Please try again.");
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyEmail) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verifyEmail, code: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Kode OTP salah.");
        setLoading(false);
        return;
      }
      await refreshAuth();
      router.push(redirectAfterLogin(data.user?.role));
      router.refresh();
    } catch {
      setError("Gagal memverifikasi OTP.");
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setIdentifier("member@videovault.demo");
    setPassword("DemoPass123!");
  };

  const fillAdminDemo = () => {
    setIdentifier("admin@hahahacorp.demo");
    setPassword("AdminPass123!");
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="border border-[#DDDDDD] bg-[#FFFFFF] shadow-[0_12px_32px_rgba(0,0,0,0.06)]">
        <div className="bg-[#1A1A1A] px-6 py-4 text-[#FDFDFD]">
          <p className="font-heading text-xs font-semibold uppercase tracking-[0.12em] text-[#C4C4C4]">
            HAHAHA Digital Member
          </p>
          <h1 className="font-heading mt-1 text-2xl font-bold uppercase tracking-tight">
            {verifyEmail ? "VERIFIKASI EMAIL" : "SIGN IN"}
          </h1>
        </div>

        <div className="p-6 sm:p-8">
          {!verifyEmail ? (
            <>
              <p className="text-sm text-[#646463]">
                Masuk menggunakan Email, No. HP / WhatsApp, atau akun Google kamu.
              </p>

              <a
                href="/api/auth/google"
                className="font-heading mt-5 flex w-full items-center justify-center gap-2.5 border border-[#CFCFCF] bg-[#FFFFFF] py-3 text-xs font-bold uppercase tracking-wider text-[#121212] transition hover:border-[#000000] hover:bg-[#F5F5F5]"
              >
                <GoogleIcon />
                <span>Continue with Google (Gmail)</span>
              </a>

              <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#9A9A9A]">
                <span className="h-px flex-1 bg-[#E5E5E5]" />
                <span>atau masuk manual</span>
                <span className="h-px flex-1 bg-[#E5E5E5]" />
              </div>

              {error && (
                <div className="mb-4 border border-red-400 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Email atau No. HP / WhatsApp
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#757575]" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="you@example.com atau 081234567890"
                      className="w-full border border-[#CFCFCF] bg-[#FDFDFD] py-3 pl-10 pr-3 text-sm text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#757575]" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full border border-[#CFCFCF] bg-[#FDFDFD] py-3 pl-10 pr-3 text-sm text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="font-heading flex w-full items-center justify-center gap-2 bg-[#000000] py-3.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
                >
                  <span>{loading ? "SIGNING IN..." : "SIGN IN"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <button
                type="button"
                onClick={() => setShowPhoneOtpModal(true)}
                className="font-heading mt-3 flex w-full items-center justify-center gap-2 border border-[#CFCFCF] bg-[#FDFDFD] py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#121212] transition hover:border-[#000000] hover:bg-[#F5F5F5] cursor-pointer"
              >
                <Phone className="h-3.5 w-3.5 text-[#FF6228]" />
                <span>Masuk / Verifikasi via OTP WhatsApp / SMS</span>
              </button>

              <div className="mt-5 space-y-2 border border-[#EEEEEE] bg-[#F5F5F5] p-3 text-xs text-[#646463]">
                <div className="flex items-center justify-between gap-2">
                  <span>Coba sebagai Member:</span>
                  <button
                    type="button"
                    onClick={fillDemo}
                    className="font-heading font-bold uppercase tracking-wider text-[#000000] underline underline-offset-4 hover:text-[#FF6228] cursor-pointer"
                  >
                    Demo Member
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-[#E5E5E5] pt-2">
                  <span>Coba Admin Dashboard:</span>
                  <button
                    type="button"
                    onClick={fillAdminDemo}
                    className="font-heading font-bold uppercase tracking-wider text-[#FF6228] underline underline-offset-4 hover:text-[#000000] cursor-pointer"
                  >
                    Demo Admin
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3 border border-[#EEEEEE] bg-[#F5F5F5] p-3.5 text-xs text-[#4A4A4A]">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6228]" />
                <div>
                  <p className="font-semibold text-[#121212]">
                    Verifikasi Email {verifyEmail}
                  </p>
                  {stagingOtp && (
                    <div className="mt-2 border border-[#000000] bg-white px-3 py-2 text-center font-mono text-lg font-extrabold tracking-[0.35em] text-[#000000]">
                      {stagingOtp}
                    </div>
                  )}
                </div>
              </div>

              {error && (
                <div className="mt-4 border border-red-400 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {error}
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                <input
                  type="text"
                  required
                  maxLength={6}
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="w-full border border-[#CFCFCF] bg-[#FDFDFD] py-3 text-center font-mono text-xl font-bold tracking-[0.4em] text-[#121212] focus:border-[#000000] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="font-heading flex w-full items-center justify-center gap-2 bg-[#000000] py-3.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
                >
                  <span>{loading ? "MEMVERIFIKASI..." : "VERIFIKASI & MASUK"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <button
                type="button"
                onClick={() => setShowPhoneOtpModal(true)}
                className="font-heading mt-3 flex w-full items-center justify-center gap-2 border border-[#CFCFCF] bg-[#FDFDFD] py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#121212] transition hover:border-[#000000] hover:bg-[#F5F5F5] cursor-pointer"
              >
                <Phone className="h-3.5 w-3.5 text-[#FF6228]" />
                <span>Kirim OTP via WhatsApp / SMS</span>
              </button>
            </>
          )}

          <p className="mt-6 text-center text-xs text-[#646463]">
            Belum punya akun?{" "}
            <Link
              href="/auth/signup"
              className="font-heading font-bold uppercase tracking-wider text-[#000000] underline underline-offset-4 hover:text-[#FF6228]"
            >
              Daftar Member
            </Link>
          </p>
        </div>
      </div>
      <PhoneOtpStagingModal
        open={showPhoneOtpModal}
        onClose={() => setShowPhoneOtpModal(false)}
      />
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
