"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  ExternalLink,
  Link2,
} from "lucide-react";
import { formatIdr } from "@/lib/format";
import type { OverviewData } from "./types";

export function AdminExternalApiTab({
  data,
  origin,
}: {
  data: OverviewData;
  origin: string;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [minShortUrls, setMinShortUrls] = useState(false);
  const [minFulfillment, setMinFulfillment] = useState(false);

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="mt-6 space-y-6">
      <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinShortUrls((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinShortUrls((p) => !p);
            }
          }}
          className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#FF6228]" />
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
              Short URL Produk &amp; Feed API (Jual di IG / TikTok / Goers / Web Lain)
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <a
              href="/api/public/products"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-heading inline-flex items-center gap-1 text-[11px] font-bold uppercase text-[#C4C4C4] hover:text-white"
            >
              <span>Open Feed JSON</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
              {minShortUrls ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </span>
          </div>
        </div>

        {!minShortUrls && (
          <div className="divide-y divide-[#EEEEEE]">
            {data.videos.map((v) => {
              const code = v.shortCode || v.slug;
              const shortUrl = `${origin}/v/${code}`;
              const apiUrl = `${origin}/api/public/products/${code}`;
              return (
                <div
                  key={v.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-heading text-sm font-bold uppercase text-[#121212]">
                      {v.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#646463]">
                      {formatIdr(v.priceIdr)} · {v.shortClicks} external clicks
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => copyText(shortUrl, `url-${v.id}`)}
                      className="font-heading inline-flex items-center gap-1.5 bg-[#000000] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#292929] cursor-pointer"
                    >
                      {copiedId === `url-${v.id}` ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>Copy /v/{code}</span>
                    </button>
                    <button
                      onClick={() => copyText(apiUrl, `api-${v.id}`)}
                      className="font-heading inline-flex items-center gap-1.5 border border-[#CFCFCF] bg-[#FFFFFF] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#121212] hover:border-[#000000] cursor-pointer"
                    >
                      {copiedId === `api-${v.id}` ? (
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                      ) : (
                        <Code2 className="h-3.5 w-3.5" />
                      )}
                      <span>Copy Product API</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="border border-[#EEEEEE] bg-[#FFFFFF]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setMinFulfillment((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMinFulfillment((p) => !p);
            }
          }}
          className="flex items-center justify-between bg-[#1A1A1A] px-5 py-3.5 text-[#FDFDFD] cursor-pointer select-none hover:bg-[#222222] transition-colors"
        >
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider">
            External Platform Fulfillment API (Auto-Unlock Setelah Beli di Platform Lain)
          </h2>
          <span className="inline-flex h-6 w-6 items-center justify-center border border-white/20 text-[#C4C4C4] hover:text-white">
            {minFulfillment ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </span>
        </div>
        {!minFulfillment && (
          <div className="space-y-4 p-6 text-xs text-[#4A4A4A]">
            <p>
              Jika kamu menjual tiket/video di platform eksternal (misal{" "}
              <strong>Goers, Lynk.id, Tokopedia, atau hahahacorp.com</strong>),
              hubungkan webhook platform tersebut ke endpoint di bawah untuk
              otomatis membuka akses video di akun member:
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 border border-[#DDDDDD] bg-[#F5F5F5] px-4 py-3">
              <div>
                <span className="font-heading text-[10px] font-bold uppercase text-[#757575]">
                  API Key (Header: x-api-key)
                </span>
                <p className="font-mono text-xs font-bold text-[#121212]">
                  {data.externalApiKey}
                </p>
              </div>
              <button
                onClick={() => copyText(data.externalApiKey, "apikey")}
                className="font-heading inline-flex items-center gap-1 border border-[#121212] bg-white px-3 py-1.5 text-[11px] font-bold uppercase cursor-pointer"
              >
                {copiedId === "apikey" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>Copy Key</span>
              </button>
            </div>

            <pre className="overflow-x-auto bg-[#111111] p-4 font-mono text-[11px] leading-relaxed text-[#FDFDFD]">
{`curl -X POST "${origin || "https://your-domain.com"}/api/public/grant-access" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${data.externalApiKey}" \\
  -d '{
    "email": "member@videovault.demo",
    "shortCode": "${data.videos[0]?.shortCode || "vol11"}",
    "externalOrderRef": "GOERS-INV-9901"
  }'`}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
