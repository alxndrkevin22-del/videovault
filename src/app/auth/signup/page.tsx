"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";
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

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshAuth } = useApp();

  const paramVerify = searchParams.get("verify") === "1";
  const paramEmail = searchParams.get("email") || "";
  const paramDelivered = searchParams.get("delivered") === "1";
  const paramStagingOtp = searchParams.get("stagingOtp") || null;
  const paramSource = searchParams.get("source");

  const [step, setStep] = useState<"register" | "verify">(() =>
    paramVerify && paramEmail ? "verify" : "register"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(() => (paramVerify ? paramEmail : ""));
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otpCode, setOtpCode] = useState("");
  const [stagingOtp, setStagingOtp] = useState<string | null>(() =>
    paramVerify ? paramStagingOtp : null
  );
  const [emailDelivered, setEmailDelivered] = useState<boolean>(() =>
    paramVerify ? paramDelivered : false
  );

  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(() =>
    paramVerify && paramSource === "google"
      ? "Akun Google terhubung! Masukkan kode OTP 6 digit yang dikirim ke email kamu untuk menyelesaikan pendaftaran."
      : null
  );
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [showPhoneOtpModal, setShowPhoneOtpModal] = useState(false);

  useEffect(() => {
    if (paramVerify && paramEmail && typeof window !== "undefined") {
      window.history.replaceState(null, "", "/auth/signup");
    }
  }, [paramVerify, paramEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign up failed.");
        setLoading(false);
        return;
      }

      if (data.requiresVerification) {
        setEmail(data.email || email);
        setEmailDelivered(Boolean(data.emailDelivered));
        setStagingOtp(data.stagingOtp || null);
        setStep("verify");
        setLoading(false);
        return;
      }

      await refreshAuth();
      router.push("/#catalog");
      router.refresh();
    } catch {
      setError("Unable to reach server. Please try again.");
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Kode OTP salah.");
        setLoading(false);
        return;
      }
      await refreshAuth();
      router.push("/#catalog");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError(null);
    setInfo(null);
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal kirim ulang OTP.");
      } else {
        setEmailDelivered(Boolean(data.emailDelivered));
        setStagingOtp(data.stagingOtp || null);
        setInfo("Kode OTP baru berhasil dibuat!");
      }
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="border border-[#DDDDDD] bg-[#FFFFFF] shadow-[0_12px_32px_rgba(0,0,0,0.06)]">
        <div className="bg-[#1A1A1A] px-6 py-4 text-[#FDFDFD]">
          <p className="font-heading text-xs font-semibold uppercase tracking-[0.12em] text-[#C4C4C4]">
            HAHAHA Digital Registration
          </p>
          <h1 className="font-heading mt-1 text-2xl font-bold uppercase tracking-tight">
            {step === "register" ? "JOIN MEMBER" : "VERIFIKASI EMAIL"}
          </h1>
        </div>

        <div className="p-6 sm:p-8">
          {step === "register" ? (
            <>
              <p className="text-sm text-[#646463]">
                Email kamu terhubung ke koleksi pembelian dan ditampilkan sebagai
                watermark personal saat pemutaran video.
              </p>

              {/* Google / Gmail Quick Sign Up */}
              <a
                href="/api/auth/google"
                className="font-heading mt-5 flex w-full items-center justify-center gap-2.5 border border-[#CFCFCF] bg-[#FFFFFF] py-3 text-xs font-bold uppercase tracking-wider text-[#121212] transition hover:border-[#000000] hover:bg-[#F5F5F5]"
              >
                <GoogleIcon />
                <span>Continue with Google (Gmail)</span>
              </a>

              <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#9A9A9A]">
                <span className="h-px flex-1 bg-[#E5E5E5]" />
                <span>atau daftar dengan email</span>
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
                    Full Name
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#757575]" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Pratama"
                      className="w-full border border-[#CFCFCF] bg-[#FDFDFD] py-3 pl-10 pr-3 text-sm text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Email Address
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#757575]" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full border border-[#CFCFCF] bg-[#FDFDFD] py-3 pl-10 pr-3 text-sm text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Phone / WhatsApp{" "}
                    <span className="font-normal text-[#757575]">(Bisa dipakai login)</span>
                  </label>
                  <div className="relative mt-1.5">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#757575]" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+62 812 3456 7890"
                      className="w-full border border-[#CFCFCF] bg-[#FDFDFD] py-3 pl-10 pr-3 text-sm text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPhoneOtpModal(true)}
                    className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#646463] underline underline-offset-2 transition hover:text-[#FF6228] cursor-pointer"
                  >
                    <Phone className="h-3 w-3" />
                    <span>Verifikasi via OTP WhatsApp / SMS?</span>
                  </button>
                </div>

                <div>
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Password{" "}
                    <span className="font-normal text-[#757575]">(Min. 8 chars)</span>
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#757575]" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full border border-[#CFCFCF] bg-[#FDFDFD] py-3 pl-10 pr-10 text-sm text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#757575] hover:text-[#121212] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="font-heading flex w-full items-center justify-center gap-2 bg-[#000000] py-3.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
                >
                  <span>{loading ? "MENGIRIM KODE OTP..." : "SIGN UP & VERIFY EMAIL"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3 border border-[#EEEEEE] bg-[#F5F5F5] p-3.5 text-xs text-[#4A4A4A]">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6228]" />
                <div>
                  <p className="font-semibold text-[#121212]">
                    {emailDelivered
                      ? `Kode OTP 6 digit telah dikirim ke ${email}`
                      : `Verifikasi Email untuk ${email}`}
                  </p>
                  <p className="mt-1 text-[11px] text-[#646463]">
                    {emailDelivered
                      ? "Cek inbox atau folder Spam kamu, lalu masukkan kode verifikasi di bawah (berlaku 10 menit)."
                      : "Mode Staging Preview: gunakan kode OTP simulasi di bawah ini untuk menyelesaikan pendaftaran:"}
                  </p>
                  {stagingOtp && (
                    <div className="mt-2.5 border border-[#000000] bg-[#FFFFFF] px-3 py-2 text-center font-mono text-lg font-extrabold tracking-[0.35em] text-[#000000]">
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
              {info && (
                <div className="mt-4 border border-emerald-400 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                  {info}
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                <div>
                  <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                    Kode OTP 6 Digit
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    inputMode="numeric"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="mt-1.5 w-full border border-[#CFCFCF] bg-[#FDFDFD] py-3 text-center font-mono text-xl font-bold tracking-[0.4em] text-[#121212] focus:border-[#000000] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="font-heading flex w-full items-center justify-center gap-2 bg-[#000000] py-3.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
                >
                  <span>{loading ? "MEMVERIFIKASI..." : "VERIFIKASI & MASUK"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-4 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resending}
                  className="font-heading inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#121212] hover:text-[#FF6228] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
                  <span>{resending ? "Mengirim..." : "Kirim Ulang OTP"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep("register");
                    setError(null);
                  }}
                  className="text-[#646463] underline hover:text-[#121212] cursor-pointer"
                >
                  Ganti Email
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowPhoneOtpModal(true)}
                className="font-heading mt-4 flex w-full items-center justify-center gap-2 border border-[#CFCFCF] bg-[#FDFDFD] py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#121212] transition hover:border-[#000000] hover:bg-[#F5F5F5] cursor-pointer"
              >
                <Phone className="h-3.5 w-3.5 text-[#FF6228]" />
                <span>Kirim OTP via WhatsApp / SMS</span>
              </button>
            </>
          )}

          <p className="mt-6 text-center text-xs text-[#646463]">
            Sudah menjadi member?{" "}
            <Link
              href="/auth/signin"
              className="font-heading font-bold uppercase tracking-wider text-[#000000] underline underline-offset-4 hover:text-[#FF6228]"
            >
              Sign In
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

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="min-h-[calc(100vh-5rem)] bg-[#F5F5F5]" />}>
      <SignUpForm />
    </Suspense>
  );
}
