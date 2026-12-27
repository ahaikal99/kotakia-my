import Image from "next/image";

type LogoProps = {
  size?: number;
  tone?: "light" | "dark";
  showText?: boolean;
};

export function Logo({ size = 36, tone = "dark", showText = true }: LogoProps) {
  return (
    <div className="flex items-center gap-3">
      <Image src="/kotakia-logo.png" alt="Kotakia" width={size} height={size} priority />
      {showText && (
        <div className="leading-none">
          <p
            className={`font-serif text-2xl font-semibold tracking-wide ${
              tone === "light" ? "text-white" : "text-ink"
            }`}
          >
            Kotakia
          </p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-400">
            E-Card
          </p>
        </div>
      )}
    </div>
  );
}
