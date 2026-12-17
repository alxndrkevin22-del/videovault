"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, LogOut, Menu, ShoppingBag, X } from "lucide-react";
import { useApp } from "./AppContext";
import { HahahaWordmark } from "./HahahaWordmark";
import { NavbarPromoPlayer } from "./NavbarPromoPlayer";

export function Navbar() {
  const { user, cartIds, ownedVideoIds, loadingAuth, signOut, setCartOpen } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleOpenCart = () => {
    setMobileOpen(false);
    setCartOpen(true);
    if (pathname !== "/") {
      router.push("/#checkout-bar");
    }
  };

  const handleSignOut = async () => {
    setMobileOpen(false);
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-[#000000] sm:h-20">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 pl-4 sm:pl-6 lg:gap-6 lg:pl-8">
        {/* Left: Official HAHAHA CORP Wordmark */}
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex shrink-0 items-center gap-3 py-2"
        >
          <HahahaWordmark size="sm" subtitle={"DIGITAL\nVAULT"} />
        </Link>

        {/* Promo Background Song Window */}
        <NavbarPromoPlayer />

        {/* Center: Desktop Uppercase Barlow Navigation */}
        <nav className="hidden min-w-0 items-center gap-4 lg:flex xl:gap-7">
          <a
            href="https://hahahacorp.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-heading inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[13px] font-semibold uppercase tracking-[0.06em] text-[#FDFDFD] transition hover:text-[#C4C4C4] xl:text-[14px]"
          >
            <span>HAHAHACORP</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#7C7C7C]" />
          </a>

          <Link
            href="/#catalog"
            className={`font-heading shrink-0 whitespace-nowrap text-[13px] font-semibold uppercase tracking-[0.06em] transition xl:text-[14px] ${
              pathname === "/"
                ? "text-[#7C7C7C]"
                : "text-[#FDFDFD] hover:text-[#C4C4C4]"
            }`}
          >
            CATALOG
          </Link>

          <Link
            href="/library"
            className={`font-heading inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold uppercase tracking-[0.06em] transition xl:text-[14px] ${
              pathname === "/library"
                ? "text-[#7C7C7C]"
                : "text-[#FDFDFD] hover:text-[#C4C4C4]"
            }`}
          >
            <span>MY LIBRARY</span>
            {user && ownedVideoIds.length > 0 && (
              <span className="bg-[#FDFDFD] px-1.5 py-0.5 text-[11px] font-bold text-[#000000]">
                {ownedVideoIds.length}
              </span>
            )}
          </Link>

          {["ADMIN", "ADMIN_EDITOR", "ADMIN_VIEWER"].includes(user?.role || "") && (
            <Link
              href="/admin"
              className="font-heading inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold uppercase tracking-[0.06em] text-[#FF6228] transition hover:text-white xl:text-[14px]"
            >
              <span>ADMIN</span>
            </Link>
          )}

          {cartIds.length > 0 && (
            <button
              type="button"
              onClick={handleOpenCart}
              className="font-heading inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border border-white/25 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#FDFDFD] transition hover:bg-[#FF6228] hover:border-[#FF6228] cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#FF6228]" />
              <span>CART ({cartIds.length})</span>
            </button>
          )}
        </nav>

        {/* Right: Signature Full-Height White Block CTA + Mobile Menu Toggle */}
        <div className="flex h-full shrink-0 items-center">
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="mr-2 flex h-10 w-10 items-center justify-center border border-white/15 text-[#FDFDFD] lg:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {!loadingAuth && (
            <>
              {user ? (
                <div className="flex h-full shrink-0 items-center">
                  <Link
                    href={
                      ["ADMIN", "ADMIN_EDITOR", "ADMIN_VIEWER"].includes(user.role)
                        ? "/admin"
                        : "/library"
                    }
                    className="hidden h-full max-w-[200px] flex-col justify-center border-l border-white/15 px-4 text-right transition hover:bg-[#1A1A1A] xl:flex"
                  >
                    <span className="font-heading truncate text-xs font-bold uppercase tracking-wider text-[#FDFDFD]">
                      {user.fullName}
                    </span>
                    <span className="truncate text-[11px] text-[#9A9A9A]">
                      {user.email}
                    </span>
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="font-heading flex h-full shrink-0 items-center gap-2 whitespace-nowrap bg-[#FFFFFF] px-3.5 text-xs font-bold uppercase tracking-[0.08em] text-[#060606] transition hover:bg-[#292929] hover:text-[#FFFFFF] sm:px-6 xl:px-7 xl:text-sm cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline">SIGN OUT</span>
                  </button>
                </div>
              ) : (
                <div className="flex h-full shrink-0 items-center">
                  <Link
                    href="/auth/signin"
                    className="font-heading hidden h-full shrink-0 items-center whitespace-nowrap px-4 text-sm font-semibold uppercase tracking-[0.06em] text-[#FDFDFD] transition hover:text-[#C4C4C4] sm:flex sm:px-6"
                  >
                    SIGN IN
                  </Link>
                  <Link
                    href="/auth/signup"
                    className="font-heading flex h-full shrink-0 items-center whitespace-nowrap bg-[#FFFFFF] px-4 text-xs font-bold uppercase tracking-[0.08em] text-[#060606] transition hover:bg-[#292929] hover:text-[#FFFFFF] sm:px-7 sm:text-sm"
                  >
                    JOIN MEMBER
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer (iOS / Android friendly) */}
      {mobileOpen && (
        <div className="border-b border-white/15 bg-[#0A0A0A] px-4 py-5 lg:hidden">
          <div className="flex flex-col gap-3">
            {user && (
              <div className="border-b border-white/15 pb-3">
                <p className="font-heading text-xs font-bold uppercase tracking-wider text-[#FDFDFD]">
                  {user.fullName}
                </p>
                <p className="text-[11px] text-[#9A9A9A]">{user.email}</p>
              </div>
            )}
            <a
              href="https://hahahacorp.com"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="font-heading flex items-center justify-between border-b border-white/10 pb-3 text-sm font-bold uppercase tracking-wider text-[#FDFDFD]"
            >
              <span>HAHAHACORP.COM</span>
              <ArrowUpRight className="h-4 w-4 text-[#7C7C7C]" />
            </a>
            <Link
              href="/#catalog"
              onClick={() => setMobileOpen(false)}
              className="font-heading border-b border-white/10 pb-3 text-sm font-bold uppercase tracking-wider text-[#FDFDFD]"
            >
              CATALOG
            </Link>
            <Link
              href="/library"
              onClick={() => setMobileOpen(false)}
              className="font-heading flex items-center justify-between border-b border-white/10 pb-3 text-sm font-bold uppercase tracking-wider text-[#FDFDFD]"
            >
              <span>MY LIBRARY</span>
              {user && ownedVideoIds.length > 0 && (
                <span className="bg-[#FDFDFD] px-2 py-0.5 text-xs font-bold text-[#000000]">
                  {ownedVideoIds.length}
                </span>
              )}
            </Link>
            {["ADMIN", "ADMIN_EDITOR", "ADMIN_VIEWER"].includes(user?.role || "") && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="font-heading border-b border-white/10 pb-3 text-sm font-bold uppercase tracking-wider text-[#FF6228]"
              >
                ADMIN DASHBOARD
              </Link>
            )}
            {cartIds.length > 0 && (
              <button
                type="button"
                onClick={handleOpenCart}
                className="font-heading flex w-full items-center gap-2 border-b border-white/10 pb-3 text-left text-sm font-bold uppercase tracking-wider text-[#FF6228] cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>CART ({cartIds.length}) — BUKA KERANJANG</span>
              </button>
            )}
            {!user && (
              <Link
                href="/auth/signin"
                onClick={() => setMobileOpen(false)}
                className="font-heading pt-1 text-sm font-bold uppercase tracking-wider text-[#C4C4C4]"
              >
                SIGN IN →
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
