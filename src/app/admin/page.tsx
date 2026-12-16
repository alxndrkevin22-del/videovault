import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getEffectivePermissions, isAdminRole } from "@/lib/admin";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth/signin?next=/admin");
  }

  if (!isAdminRole(user.role) || user.isRevoked) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="border border-[#DDDDDD] bg-[#FFFFFF] p-8">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#FF6228]" />
          <h1 className="font-heading mt-4 text-2xl font-bold uppercase text-[#121212]">
            {user.isRevoked ? "Akses Admin Dicabut (Revoked)" : "Admin Access Required"}
          </h1>
          <p className="mt-2 text-sm text-[#646463]">
            {user.isRevoked ? (
              <>
                Akses admin untuk akun <strong>{user.email}</strong> telah di-revoke oleh Super Admin.
              </>
            ) : (
              <>
                Akun kamu ({user.email}) terdaftar sebagai <strong>MEMBER</strong>.
                Silakan sign in dengan akun Admin untuk mengakses dashboard ini.
              </>
            )}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/library"
              className="font-heading bg-[#000000] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
            >
              Ke My Library
            </Link>
            <Link
              href="/auth/signin?next=/admin"
              className="font-heading border border-[#121212] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#121212]"
            >
              Ganti Akun
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminDashboardClient
      adminEmail={user.email}
      adminRole={user.role}
      adminPermissions={getEffectivePermissions(user)}
    />
  );
}
