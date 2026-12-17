export function HahahaWordmark({
  size = "sm",
  subtitle = "DIGITAL\nVAULT",
}: {
  size?: "sm" | "lg";
  subtitle?: string;
}) {
  const isLg = size === "lg";
  const lines = subtitle ? subtitle.split("\n") : [];
  return (
    <div className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap select-none">
      <img
        src="https://hahahacorp.com/wp-content/uploads/2024/03/Logo-3-1.png"
        alt="HAHAHA Corp"
        className={
          isLg
            ? "h-16 w-auto shrink-0 object-contain sm:h-24 drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)]"
            : "h-8 w-auto shrink-0 object-contain sm:h-9"
        }
      />
      {lines.length > 0 && (
        <span
          className={`font-heading shrink-0 flex-col justify-center whitespace-nowrap border-l border-white/30 pl-2.5 font-bold uppercase tracking-[0.2em] text-[#C4C4C4] ${
            isLg
              ? "inline-flex text-xs leading-[1.2] sm:text-sm"
              : "hidden text-[10px] leading-[1.15] sm:inline-flex"
          }`}
        >
          {lines.map((line, idx) => (
            <span key={idx}>{line}</span>
          ))}
        </span>
      )}
    </div>
  );
}
