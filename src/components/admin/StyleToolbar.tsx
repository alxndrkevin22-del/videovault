"use client";

import type { TextStyleConfig } from "@/lib/site-settings";

const SWATCHES = ["#121212", "#757575", "#FF6228", "#FDFDFD"];

export function StyleToolbar({
  value,
  onChange,
  disabled,
}: {
  value: TextStyleConfig;
  onChange: (next: TextStyleConfig) => void;
  disabled: boolean;
}) {
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 border border-[#E5E5E5] bg-[#F7F7F7] px-2 py-1.5 text-[10px]">
      <select
        disabled={disabled}
        value={value.font || "heading"}
        onChange={(e) =>
          onChange({
            ...value,
            font: e.target.value as TextStyleConfig["font"],
          })
        }
        aria-label="Font family"
        className="border border-[#CFCFCF] bg-white px-1.5 py-1 text-[10px] font-semibold text-[#121212] focus:outline-none"
      >
        <option value="heading">Heading</option>
        <option value="body">Body</option>
        <option value="serif">Serif</option>
        <option value="mono">Mono</option>
      </select>

      <select
        disabled={disabled}
        value={value.size || "md"}
        onChange={(e) =>
          onChange({
            ...value,
            size: e.target.value as TextStyleConfig["size"],
          })
        }
        aria-label="Font size"
        className="border border-[#CFCFCF] bg-white px-1.5 py-1 text-[10px] font-semibold text-[#121212] focus:outline-none"
      >
        <option value="sm">SM</option>
        <option value="md">MD</option>
        <option value="lg">LG</option>
        <option value="xl">XL</option>
      </select>

      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange({ ...value, bold: !value.bold })}
        className={`border px-2 py-1 font-bold cursor-pointer ${
          value.bold
            ? "border-[#000000] bg-[#000000] text-white"
            : "border-[#CFCFCF] bg-white text-[#121212]"
        }`}
        title="Bold"
      >
        B
      </button>

      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange({ ...value, italic: !value.italic })}
        className={`border px-2 py-1 italic cursor-pointer ${
          value.italic
            ? "border-[#000000] bg-[#000000] text-white"
            : "border-[#CFCFCF] bg-white text-[#121212]"
        }`}
        title="Italic"
      >
        I
      </button>

      <div className="flex items-center gap-1 pl-1">
        <input
          type="color"
          disabled={disabled}
          value={value.color || "#121212"}
          onChange={(e) => onChange({ ...value, color: e.target.value })}
          title="Pilih warna kustom"
          className="h-5 w-5 cursor-pointer border border-[#CFCFCF] bg-white p-0"
        />
        {SWATCHES.map((hex) => (
          <button
            key={hex}
            type="button"
            disabled={disabled}
            onClick={() => onChange({ ...value, color: hex })}
            title={hex}
            style={{ backgroundColor: hex }}
            className={`h-4 w-4 border cursor-pointer ${
              (value.color || "").toUpperCase() === hex
                ? "border-[#FF6228] ring-1 ring-[#FF6228]"
                : "border-[#CCCCCC]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
