"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { useApp } from "@/components/AppContext";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/library";
  const { refreshAuth } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      await refreshAuth();
      const targetUrl =
        searchParams.get("next") ||
        (data.user?.role === "ADMIN" ? "/admin" : "/library");
      router.push(targetUrl);
      router.refresh();
    } catch {
      setError("Unable to reach server. Please try again.");
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail("member@videovault.demo");
    setPassword("DemoPass123!");
  };

  const fillAdminDemo = () => {
    setEmail("admin@hahahacorp.demo");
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
            SIGN IN
          </h1>
        </div>

        <div className="p-6 sm:p-8">
          <p className="text-sm text-[#646463]">
            Masuk untuk mengakses tayangan yang sudah dibeli dan melanjutkan
            checkout.
          </p>

          {error && (
            <div className="mt-4 border border-red-400 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
