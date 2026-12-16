"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, Phone, User } from "lucide-react";
import { useApp } from "@/components/AppContext";

export default function SignUpPage() {
  const router = useRouter();
  const { refreshAuth } = useApp();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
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
      await refreshAuth();
      router.push("/#catalog");
      router.refresh();
    } catch {
      setError("Unable to reach server. Please try again.");
      setLoading(false);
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
            JOIN MEMBER
          </h1>
        </div>

        <div className="p-6 sm:p-8">
          <p className="text-sm text-[#646463]">
            Email kamu terhubung ke koleksi pembelian dan ditampilkan sebagai
            watermark personal saat pemutaran video.
          </p>

          {error && (
            <div className="mt-4 border border-red-400 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                <span className="font-normal text-[#757575]">(Optional)</span>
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
            </div>

            <div>
              <label className="font-heading block text-xs font-bold uppercase tracking-wider text-[#121212]">
                Password{" "}
                <span className="font-normal text-[#757575]">(Min. 8 chars)</span>
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#757575]" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full border border-[#CFCFCF] bg-[#FDFDFD] py-3 pl-10 pr-3 text-sm text-[#121212] placeholder-[#9A9A9A] focus:border-[#000000] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="font-heading flex w-full items-center justify-center gap-2 bg-[#000000] py-3.5 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] transition hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
            >
              <span>{loading ? "CREATING ACCOUNT..." : "SIGN UP & BROWSE"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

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
    </div>
  );
}
