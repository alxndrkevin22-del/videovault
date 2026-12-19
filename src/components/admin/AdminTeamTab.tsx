"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Pencil,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  PERMISSION_OPTIONS,
  ROLE_PRESETS,
  type AdminTeamMember,
} from "@/components/admin/types";

export function AdminTeamTab({
  teamMembers,
  currentAdminId,
  onReload,
  onSuccess,
}: {
  teamMembers: AdminTeamMember[];
  currentAdminId?: string;
  onReload: () => Promise<void>;
  onSuccess: (msg: string | null) => void;
}) {
  const [minForm, setMinForm] = useState(true);
  const [minList, setMinList] = useState(true);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState("");
  const [teamEmail, setTeamEmail] = useState("");
  const [teamPhone, setTeamPhone] = useState("");
  const [teamPassword, setTeamPassword] = useState("");
  const [teamRole, setTeamRole] = useState<
    "ADMIN" | "ADMIN_EDITOR" | "ADMIN_VIEWER"
  >("ADMIN_VIEWER");
  const [teamPerms, setTeamPerms] = useState<string[]>(
    ROLE_PRESETS.ADMIN_VIEWER.perms
  );
  const [teamSubmitting, setTeamSubmitting] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);

  const resetTeamForm = () => {
    setEditingTeamId(null);
    setTeamName("");
    setTeamEmail("");
    setTeamPhone("");
    setTeamPassword("");
    setTeamRole("ADMIN_VIEWER");
    setTeamPerms(ROLE_PRESETS.ADMIN_VIEWER.perms);
    setTeamError(null);
  };

  const applyRolePreset = (role: "ADMIN" | "ADMIN_EDITOR" | "ADMIN_VIEWER") => {
    setTeamRole(role);
    setTeamPerms(ROLE_PRESETS[role].perms);
  };

  const startEditTeamMember = (member: AdminTeamMember) => {
    setEditingTeamId(member.id);
    setTeamName(member.fullName);
    setTeamEmail(member.email);
    setTeamPhone(member.phone === "-" ? "" : member.phone);
    setTeamPassword("");
    setTeamRole(member.role);
    setTeamPerms(member.permissions);
    setTeamError(null);
    onSuccess(null);
    setMinForm(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSaveTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamError(null);
    onSuccess(null);
    setTeamSubmitting(true);

    try {
      const isEditing = Boolean(editingTeamId);
      const endpoint = isEditing
        ? `/api/admin/team/${editingTeamId}`
        : "/api/admin/team";
      const method = isEditing ? "PATCH" : "POST";

      const payload = isEditing
        ? {
            fullName: teamName,
            phone: teamPhone || null,
            role: teamRole,
            permissions: teamPerms,
            newPassword: teamPassword || undefined,
          }
        : {
            fullName: teamName,
            email: teamEmail,
            phone: teamPhone || undefined,
            password: teamPassword,
            role: teamRole,
            permissions: teamPerms,
          };

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setTeamError(json.error || "Gagal menyimpan akun admin.");
        setTeamSubmitting(false);
        return;
      }

      onSuccess(
        isEditing
          ? `Akses admin "${json.member.fullName}" berhasil diperbarui!`
          : `Akun admin "${json.member.fullName}" (${json.member.email}) berhasil dibuat!`
      );
      resetTeamForm();
      await onReload();
    } catch {
      setTeamError("Terjadi kesalahan jaringan.");
    } finally {
      setTeamSubmitting(false);
    }
  };

  const toggleTeamRevoke = async (member: AdminTeamMember) => {
    onSuccess(null);
    const res = await fetch(`/api/admin/team/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isRevoked: !member.isRevoked }),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal mengubah status akses.");
      return;
    }
    onSuccess(
      !member.isRevoked
        ? `Akses admin "${member.fullName}" telah di-REVOKE!`
        : `Akses admin "${member.fullName}" telah dipulihkan (AKTIF)!`
    );
    await onReload();
  };

  const deleteTeamMember = async (member: AdminTeamMember) => {
    if (
      !confirm(
        `Cabut permanen & hapus akses admin "${member.fullName}" (${member.email})?`
      )
    )
      return;
    const res = await fetch(`/api/admin/team/${member.id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal menghapus akun admin.");
      return;
    }
    if (editingTeamId === member.id) resetTeamForm();
    onSuccess(`Akun admin "${member.fullName}" telah dihapus.`);
    await onReload();
  };

  return (
    <div className="mt-6 space-y-6">
      <form
        onSubmit={handleSaveTeamMember}
        className="border border-[#000000] bg-[#FFFFFF] shadow-[0_10px_28px_rgba(0,0,0,0.06)]"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinForm((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinForm((p) => !p);
            }
          }}
          className="flex flex-wrap items-center justify-between gap-2 bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <div>
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
              {editingTeamId
                ? "Edit Role & Izin Akun Admin"
                : "Buat Akun Admin Baru"}
            </h2>
            <p className="mt-0.5 text-[11px] text-[#C4C4C4]">
              Atur role preset (Super Admin / Editor / Viewer) atau pilih izin
              granular per modul.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {editingTeamId && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  resetTeamForm();
                }}
                className="text-xs text-[#C4C4C4] hover:text-white cursor-pointer"
              >
                Batal Edit ✕
              </button>
            )}
            <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minForm ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </span>
          </div>
        </div>

        {!minForm && (
          <div className="space-y-5 p-6">
            {teamError && (
              <div className="border border-red-400 bg-red-50 px-3 py-2 text-xs text-red-800">
                {teamError}
              </div>
            )}

            <div>
              <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#646463]">
                Pilih Role Preset
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                {(["ADMIN_VIEWER", "ADMIN_EDITOR", "ADMIN"] as const).map(
                  (r) => {
                    const info = ROLE_PRESETS[r];
                    const active = teamRole === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => applyRolePreset(r)}
                        className={`border p-3.5 text-left transition cursor-pointer ${
                          active
                            ? "border-[#000000] bg-[#111111] text-[#FDFDFD]"
                            : "border-[#DDDDDD] bg-[#F5F5F5] text-[#121212] hover:border-[#000000]"
                        }`}
                      >
                        <p className="font-heading text-xs font-bold uppercase tracking-wider">
                          {info.label}
                        </p>
                        <p
                          className={`mt-1 text-[11px] ${
                            active ? "text-[#C4C4C4]" : "text-[#646463]"
                          }`}
                        >
                          {info.desc}
                        </p>
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  Nama Lengkap *
                </label>
                <input
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Contoh: Raka Marketing"
                  className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                />
              </div>
              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  Email Login *
                </label>
                <input
                  type="email"
                  required
                  disabled={Boolean(editingTeamId)}
                  value={teamEmail}
                  onChange={(e) => setTeamEmail(e.target.value)}
                  placeholder="raka@hahahacorp.com"
                  className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm disabled:bg-[#F5F5F5] focus:border-[#000000] focus:outline-none"
                />
              </div>
              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  {editingTeamId
                    ? "Reset Password (Opsional)"
                    : "Password Awal *"}
                </label>
                <input
                  type="password"
                  required={!editingTeamId}
                  minLength={editingTeamId ? 0 : 8}
                  value={teamPassword}
                  onChange={(e) => setTeamPassword(e.target.value)}
                  placeholder={
                    editingTeamId
                      ? "Kosongkan jika tidak ubah"
                      : "Minimal 8 karakter"
                  }
                  className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                />
              </div>
              <div>
                <label className="font-heading block text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                  No. HP (Opsional)
                </label>
                <input
                  value={teamPhone}
                  onChange={(e) => setTeamPhone(e.target.value)}
                  placeholder="+62812..."
                  className="mt-1 w-full border border-[#CFCFCF] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                />
              </div>
            </div>

            <div className="border border-[#EEEEEE] bg-[#F5F5F5] p-4">
              <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-[#121212]">
                Izin Akses Granular (Custom per Akun)
              </p>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {PERMISSION_OPTIONS.map((perm) => {
                  const checked = teamPerms.includes(perm.key);
                  return (
                    <label
                      key={perm.key}
                      className={`flex items-center gap-2 border px-3 py-2 text-xs cursor-pointer ${
                        checked
                          ? "border-[#000000] bg-white font-semibold text-[#121212]"
                          : "border-[#DDDDDD] bg-white/70 text-[#646463]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setTeamPerms((prev) =>
                            prev.includes(perm.key)
                              ? prev.filter((p) => p !== perm.key)
                              : [...prev, perm.key]
                          )
                        }
                        className="h-3.5 w-3.5 accent-[#000000]"
                      />
                      <span>{perm.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={teamSubmitting || teamPerms.length === 0}
              className="font-heading inline-flex items-center gap-2 bg-[#000000] px-6 py-3 text-xs font-bold uppercase tracking-[0.1em] text-[#FDFDFD] hover:bg-[#292929] disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4 text-[#FF6228]" />
              <span>
                {teamSubmitting
                  ? "MENYIMPAN..."
                  : editingTeamId
                  ? "SIMPAN PERUBAHAN AKSES"
                  : "BUAT AKUN ADMIN"}
              </span>
            </button>
          </div>
        )}
      </form>

      <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinList((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinList((p) => !p);
            }
          }}
          className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
            Daftar Akun Admin &amp; Kontrol Akses ({teamMembers.length})
          </h2>
          <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
            {minList ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </span>
        </div>

        {!minList && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EEEEEE] bg-[#F5F5F5] font-heading uppercase tracking-wider text-[#646463]">
                <tr>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Izin Aktif</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEEEEE]">
                {teamMembers.map((m) => {
                  const isSelf = m.id === currentAdminId;
                  return (
                    <tr
                      key={m.id}
                      className={
                        m.isRevoked
                          ? "bg-red-50/40 opacity-75"
                          : "hover:bg-[#FAFAFA]"
                      }
                    >
                      <td className="px-4 py-3">
                        <p className="font-heading font-bold text-[#121212]">
                          {m.fullName}{" "}
                          {isSelf && (
                            <span className="text-[10px] text-[#FF6228]">
                              (Kamu)
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-[11px] text-[#757575]">
                          {m.email}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-heading px-2 py-0.5 text-[10px] font-bold uppercase ${
                            m.role === "ADMIN"
                              ? "bg-[#111111] text-[#FF6228]"
                              : m.role === "ADMIN_EDITOR"
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {m.role === "ADMIN"
                            ? "SUPER ADMIN"
                            : m.role === "ADMIN_EDITOR"
                            ? "EDITOR"
                            : "VIEWER"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {m.permissions.map((p) => (
                            <span
                              key={p}
                              className="border border-[#DDDDDD] bg-[#F5F5F5] px-1.5 py-0.5 font-mono text-[10px] text-[#121212]"
                            >
                              {p}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-heading px-2.5 py-1 text-[10px] font-bold uppercase ${
                            m.isRevoked
                              ? "bg-red-100 text-red-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {m.isRevoked ? "REVOKED" : "AKTIF"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isSelf ? (
                          <span className="text-[11px] text-[#9A9A9A]">
                            Owner Aktif
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditTeamMember(m)}
                              title="Edit role & izin"
                              className="p-1.5 text-[#121212] hover:bg-[#F5F5F5] hover:text-[#FF6228] cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleTeamRevoke(m)}
                              className={`font-heading px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                                m.isRevoked
                                  ? "bg-emerald-700 text-white hover:bg-emerald-800"
                                  : "bg-red-700 text-white hover:bg-red-800"
                              }`}
                            >
                              {m.isRevoked ? "Restore Access" : "Revoke Access"}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTeamMember(m)}
                              title="Cabut permanen"
                              className="p-1.5 text-[#757575] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
