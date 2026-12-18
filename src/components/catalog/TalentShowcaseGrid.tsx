"use client";

import { ArrowRight, Sparkles } from "lucide-react";

const HAHAHA_TALENTS = [
  {
    name: "Ernest Prakasa",
    role: "Founder · Comic · Director",
    filterKey: "Ernest",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/ERNEST-2-600x784.png",
  },
  {
    name: "Arie Kriting",
    role: "Stand-Up Comedian",
    filterKey: "Arie Kriting",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/ARIE-2-600x784.png",
  },
  {
    name: "Boah Sartika",
    role: "Stand-Up Comedian",
    filterKey: "Boah Sartika",
    photo: "https://hahahacorp.com/wp-content/uploads/2024/03/BOAH-1-600x784.png",
  },
  {
    name: "Ge Pamungkas",
    role: "Comic · Actor",
    filterKey: "Ge Pamungkas",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/GE-2-600x784.png",
  },
  {
    name: "Ardit Erwandha",
    role: "Comic · Actor",
    filterKey: "Ardit",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/ARDIT_2-600x784.png",
  },
  {
    name: "Bene Dion",
    role: "Writer · Director · Comic",
    filterKey: "Bene",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/BENE-2-600x784.png",
  },
  {
    name: "Priska Baru Segu",
    role: "Stand-Up Comedian",
    filterKey: "Priska",
    photo: "https://hahahacorp.com/wp-content/uploads/2023/10/PRISKA-2-600x784.png",
  },
  {
    name: "Soleh Solihun",
    role: "Comic · Presenter",
    filterKey: "Soleh",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/SOLEH-2-600x784.png",
  },
  {
    name: "Muhadkly Acho",
    role: "Comic · Writer · Director",
    filterKey: "Acho",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/01/ACHO-2-600x784.png",
  },
  {
    name: "Kristo Immanuel",
    role: "Comic · Impersonator",
    filterKey: "Kristo",
    photo: "https://hahahacorp.com/wp-content/uploads/2021/06/KRISTO-1-600x784.png",
  },
];

interface TalentShowcaseGridProps {
  talentFilter: string | null;
  onSelectTalent: (filterKey: string | null) => void;
}

export function TalentShowcaseGrid({
  talentFilter,
  onSelectTalent,
}: TalentShowcaseGridProps) {
  return (
    <div className="mt-20 border-t border-[#DDDDDD] pt-14">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-[#FF6228]">
            Eksplorasi Berdasarkan Komika · hahahacorp.com
          </p>
          <h3 className="font-heading mt-1 text-2xl font-bold uppercase text-[#121212] sm:text-4xl">
            TALENT{" "}
            <span className="font-normal italic text-[#757575]">
              HAHAHA CORP
            </span>
          </h3>
        </div>
        <a
          href="https://hahahacorp.com/talents/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-heading inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#121212] underline underline-offset-4 hover:text-[#FF6228]"
        >
          <span>Lihat Semua Talent</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {HAHAHA_TALENTS.map((talent) => {
          const active =
            talentFilter === talent.filterKey && Boolean(talent.filterKey);
          return (
            <button
              key={talent.name}
              type="button"
              onClick={() => {
                onSelectTalent(active ? null : talent.filterKey);
                document
                  .getElementById("catalog")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`group flex flex-col overflow-hidden border text-left transition duration-300 hover:-translate-y-1 cursor-pointer ${
                active
                  ? "border-[#FF6228] bg-[#111111] text-white"
                  : "border-[#1A1A1A] bg-[#111111] text-[#FDFDFD]"
              }`}
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-b from-[#2A2A2A] to-[#0A0A0A]">
                <img
                  src={talent.photo}
                  alt={talent.name}
                  className="h-full w-full object-cover object-top grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0"
                />
              </div>
              <div className="flex items-center justify-between gap-1.5 bg-[#000000] px-2.5 py-2">
                <div className="min-w-0">
                  <p className="font-heading truncate text-[11px] font-bold uppercase leading-tight text-[#FDFDFD]">
                    {talent.name}
                  </p>
                  <p className="mt-0.5 text-[9px] text-[#9A9A9A] line-clamp-1">
                    {talent.role}
                  </p>
                </div>
                <ArrowRight className="h-3 w-3 shrink-0 text-[#FF6228] transition group-hover:translate-x-0.5" />
              </div>
            </button>
          );
        })}

        {(HAHAHA_TALENTS.length % 5 === 4 || HAHAHA_TALENTS.length % 2 === 1) && (
          <div className="flex flex-col items-center justify-center border border-dashed border-[#333333] bg-[#0B0B0B] p-4 text-center text-[#FDFDFD]">
            <Sparkles className="h-6 w-6 text-[#FF6228]" />
            <p className="font-heading mt-2 text-xs font-bold uppercase tracking-[0.14em] text-white">
              WHO&apos;S NEXT?
            </p>
            <p className="mt-1 text-[10px] text-[#9A9A9A]">
              Talenta baru HAHAHA Corp segera hadir
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
