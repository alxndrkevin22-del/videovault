"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCheck,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Trash2,
} from "lucide-react";

interface ContactMsg {
  id: string;
  senderName: string | null;
  contactInfo: string;
  message: string;
  status: "UNREAD" | "READ" | "RESOLVED" | string;
  userId: string | null;
  createdAt: string;
}

function isEmailContact(contact: string): boolean {
  return contact.includes("@");
}

function toWaHref(contact: string): string {
  const digits = contact.replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

export function AdminInboxPanel({
  canEdit,
  onUnreadCountChange,
}: {
  canEdit: boolean;
  onUnreadCountChange?: (count: number) => void;
}) {
  const [messages, setMessages] = useState<ContactMsg[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshStatus, setRefreshStatus] = useState<"idle" | "loading" | "done">("idle");
  const [filter, setFilter] = useState<"ALL" | "UNREAD" | "RESOLVED">("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMessages = useCallback(async (manual = false) => {
    setLoading(true);
    if (manual) setRefreshStatus("loading");
    setError(null);
    try {
      const [res] = await Promise.all([
        fetch("/api/admin/messages", { cache: "no-store" }),
        manual ? new Promise((r) => setTimeout(r, 420)) : Promise.resolve(),
      ]);
      if (!res.ok) {
        setError("Gagal memuat inbox pesan.");
        if (manual) setRefreshStatus("idle");
        return;
      }
      const data = (await res.json()) as {
        messages?: ContactMsg[];
        unreadCount?: number;
      };
      const list = data.messages || [];
      setMessages(list);
      onUnreadCountChange?.(
        typeof data.unreadCount === "number"
          ? data.unreadCount
          : list.filter((m) => m.status === "UNREAD").length
      );
      if (manual) {
        setRefreshStatus("done");
        setTimeout(() => {
          setRefreshStatus((prev) => (prev === "done" ? "idle" : prev));
        }, 1800);
      }
    } catch {
      setError("Koneksi error saat memuat inbox.");
      if (manual) setRefreshStatus("idle");
    } finally {
      setLoading(false);
    }
  }, [onUnreadCountChange]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const updateStatus = async (
    id: string,
    status: "UNREAD" | "READ" | "RESOLVED"
  ) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/messages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Gagal memperbarui status pesan.");
        return;
      }
      setMessages((prev) => {
        const next = prev.map((m) => (m.id === id ? { ...m, status } : m));
        onUnreadCountChange?.(next.filter((m) => m.status === "UNREAD").length);
        return next;
      });
    } catch {
      setError("Koneksi terputus saat memperbarui pesan.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteMessage = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/messages/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Gagal menghapus pesan.");
        return;
      }
      setMessages((prev) => {
        const next = prev.filter((m) => m.id !== id);
        onUnreadCountChange?.(next.filter((m) => m.status === "UNREAD").length);
        return next;
      });
    } catch {
      setError("Koneksi terputus saat menghapus pesan.");
    } finally {
      setBusyId(null);
    }
  };

  const unreadCount = messages.filter((m) => m.status === "UNREAD").length;
  const resolvedCount = messages.filter((m) => m.status === "RESOLVED").length;

  const filtered = messages.filter((m) => {
    if (filter === "UNREAD") return m.status === "UNREAD";
    if (filter === "RESOLVED") return m.status === "RESOLVED";
    return true;
  });

  return (
    <div className="mt-6 space-y-6">
      <div className="border border-[#EEEEEE] bg-[#FFFFFF] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEEEEE] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[#111111] text-[#FF6228]">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-heading text-base font-bold uppercase tracking-wider text-[#121212]">
                Inbox Pesan Contact Us
              </h2>
              <p className="text-xs text-[#646463]">
                Semua pertanyaan &amp; pesan dari form Contact Us di halaman utama.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadMessages(true)}
            disabled={refreshStatus === "loading"}
            className={`font-heading inline-flex items-center gap-2 border px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer active:scale-95 disabled:opacity-70 ${
              refreshStatus === "done"
                ? "border-emerald-600 bg-emerald-600 text-white"
                : refreshStatus === "loading"
                ? "border-[#FF6228] bg-[#111111] text-[#FF6228]"
                : "border-[#CFCFCF] bg-white text-[#121212] hover:border-[#000000]"
            }`}
          >
            {refreshStatus === "done" ? (
              <CheckCheck className="h-3.5 w-3.5" />
            ) : (
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  refreshStatus === "loading" ? "animate-spin" : ""
                }`}
              />
            )}
            <span>
              {refreshStatus === "loading"
                ? "Syncing..."
                : refreshStatus === "done"
                ? "Updated!"
                : "Refresh"}
            </span>
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="border border-[#EEEEEE] bg-[#F5F5F5] px-4 py-3">
            <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#757575]">
              Total Pesan
            </p>
            <p className="font-heading mt-1 text-2xl font-bold text-[#121212]">
              {messages.length}
            </p>
          </div>
          <div className="border border-[#EEEEEE] bg-[#FFF4EE] px-4 py-3">
            <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#FF6228]">
              Belum Dibaca
            </p>
            <p className="font-heading mt-1 text-2xl font-bold text-[#FF6228]">
              {unreadCount}
            </p>
          </div>
          <div className="border border-[#EEEEEE] bg-emerald-50 px-4 py-3">
            <p className="font-heading text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              Selesai
            </p>
            <p className="font-heading mt-1 text-2xl font-bold text-emerald-900">
              {resolvedCount}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { key: "ALL", label: `Semua (${messages.length})` },
              { key: "UNREAD", label: `Belum Dibaca (${unreadCount})` },
              { key: "RESOLVED", label: `Selesai (${resolvedCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`font-heading px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                filter === f.key
                  ? "bg-[#000000] text-white"
                  : "border border-[#DDDDDD] bg-white text-[#646463] hover:border-[#000000] hover:text-[#121212]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 border border-red-400 bg-red-50 px-4 py-2.5 text-xs text-red-800">
            {error}
          </div>
        )}

        {loading && messages.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-xs text-[#646463]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Memuat pesan masuk...
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 border border-dashed border-[#DDDDDD] bg-[#FAFAFA] py-12 text-center text-xs text-[#757575]">
            Belum ada pesan di kategori ini.
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {filtered.map((msg) => {
              const isEmail = isEmailContact(msg.contactInfo);
              const busy = busyId === msg.id;
              return (
                <div
                  key={msg.id}
                  className={`border p-4 transition ${
                    msg.status === "UNREAD"
                      ? "border-[#FF6228]/50 bg-[#FFF9F6]"
                      : "border-[#EEEEEE] bg-[#FDFDFD]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-sm font-bold uppercase text-[#121212]">
                          {msg.senderName || "Pengunjung"}
                        </span>
                        <span
                          className={`font-heading px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            msg.status === "UNREAD"
                              ? "bg-[#FF6228] text-white"
                              : msg.status === "RESOLVED"
                                ? "bg-emerald-600 text-white"
                                : "bg-[#E5E5E5] text-[#4A4A4A]"
                          }`}
                        >
                          {msg.status}
                        </span>
                        <span className="text-[11px] text-[#757575]">
                          {new Date(msg.createdAt).toLocaleString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <a
                        href={
                          isEmail
                            ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(msg.contactInfo)}&su=${encodeURIComponent("Re: Pesan HAHAHA Digital")}`
                            : toWaHref(msg.contactInfo)
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1.5 border border-[#DDDDDD] bg-white px-2.5 py-1 text-xs font-medium text-[#121212] transition hover:border-[#000000]"
                      >
                        {isEmail ? (
                          <Mail className="h-3.5 w-3.5 text-[#FF6228]" />
                        ) : (
                          <Phone className="h-3.5 w-3.5 text-[#25D366]" />
                        )}
                        <span>{msg.contactInfo}</span>
                        <ArrowUpRight className="h-3 w-3 text-[#757575]" />
                      </a>
                    </div>

                    {canEdit && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {msg.status === "UNREAD" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void updateStatus(msg.id, "READ")}
                            className="font-heading inline-flex items-center gap-1 border border-[#CFCFCF] bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#121212] hover:border-[#000000] cursor-pointer disabled:opacity-50"
                          >
                            <Check className="h-3 w-3" />
                            <span>Tandai Dibaca</span>
                          </button>
                        )}
                        {msg.status !== "RESOLVED" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void updateStatus(msg.id, "RESOLVED")}
                            className="font-heading inline-flex items-center gap-1 border border-emerald-600 bg-emerald-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                          >
                            <CheckCheck className="h-3 w-3" />
                            <span>Selesai</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void deleteMessage(msg.id)}
                          aria-label="Hapus pesan"
                          className="font-heading inline-flex items-center gap-1 border border-[#CFCFCF] bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-red-700 hover:border-red-500 hover:bg-red-50 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="mt-3 whitespace-pre-wrap border-t border-[#EEEEEE] pt-3 text-xs leading-relaxed text-[#222222]">
                    {msg.message}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
