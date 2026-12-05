export function PlateImg({ code, size = 360, className = "" }: { code: string; size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/api/plate/${code}`} width={size} height={size} alt="Pelat uji: lingkaran titik-titik berwarna yang mungkin memuat angka" className={`rounded-full bg-[#f4f4f1] ${className}`} style={{ maxWidth: "100%", height: "auto", aspectRatio: "1 / 1" }} />
  );
}
