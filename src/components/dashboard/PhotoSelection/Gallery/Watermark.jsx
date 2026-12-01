"use client";

const CARD_PLACE = {
  "bottom-right": "bottom-2 right-2 sm:bottom-3 sm:right-3",
  "bottom-left": "bottom-2 left-2 sm:bottom-3 sm:left-3",
  "top-right": "top-14 right-2 sm:top-14 sm:right-3",
  "top-left": "top-2 left-2 sm:top-3 sm:left-3",
  center: "inset-0 grid place-items-center",
};

const IMAGE_PLACE = {
  "bottom-right": "bottom-2 right-2 sm:bottom-3 sm:right-3",
  "bottom-left": "bottom-2 left-2 sm:bottom-3 sm:left-3",
  "top-right": "top-2 right-2 sm:top-3 sm:right-3",
  "top-left": "top-2 left-2 sm:top-3 sm:left-3",
  center: "inset-0 grid place-items-center",
};

const SIZES = {
  sm: { logo: "h-6 max-w-14", text: "text-[10px]" },
  md: { logo: "h-10 max-w-24", text: "text-sm" },
  lg: { logo: "h-14 max-w-32", text: "text-lg" },
};

function MarkContent({ watermark, size }) {
  const look = SIZES[size] || SIZES.sm;
  const logo = watermark.logoUrl ? <img src={watermark.logoUrl} alt="" className={`object-contain drop-shadow ${look.logo}`} /> : null;
  const text = watermark.text ? <span className={`font-serif font-bold tracking-widest text-white drop-shadow ${look.text}`}>{watermark.text}</span> : null;
  return <span className="flex max-w-full flex-col items-center gap-1">{logo}{text}</span>;
}

export default function Watermark({ watermark, size = "sm", fit = "card" }) {
  if (!watermark?.enabled || (!watermark.text && !watermark.logoUrl)) return null;
  const opacity = Number(watermark.opacity) || 0.45;
  const place = fit === "image" ? IMAGE_PLACE : CARD_PLACE;
  if (watermark.position === "diagonal") {
    return (
      <div className="pointer-events-none absolute inset-0 z-10 flex rotate-[-25deg] scale-125 flex-col justify-around overflow-hidden select-none" style={{ opacity }}>
        {[0, 1, 2].map((row) => <div key={row} className="flex items-center justify-around"><MarkContent watermark={watermark} size={size} /><MarkContent watermark={watermark} size={size} /></div>)}
      </div>
    );
  }
  return (
    <div className={`pointer-events-none absolute z-10 select-none ${watermark.position === "center" ? "" : "max-w-[46%]"} ${place[watermark.position] || place["bottom-right"]}`} style={{ opacity }}>
      <MarkContent watermark={watermark} size={size} />
    </div>
  );
}
