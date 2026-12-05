import { getDb } from "@/lib/db";
import { plateSvg, type PlateDesign } from "@/lib/plates/generator";
import { DESIGNS } from "@/lib/plates/designs";
import { j } from "@/lib/service";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  let svg: string;
  if (code === "demo") {
    svg = plateSvg(7421, "74", DESIGNS.SKRINING_A);
  } else {
    if (!/^[A-Z]-\d{2}$/.test(code)) return new Response("Not found", { status: 404 });
    const p = await getDb().plate.findFirst({ where: { code, active: true } });
    if (!p) return new Response("Not found", { status: 404 });
    const d = j<PlateDesign & { name?: string }>(p.design, DESIGNS.SKRINING_A);
    svg = plateSvg(p.seed, p.normalAnswer, d);
  }
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "private, max-age=600", "X-Content-Type-Options": "nosniff" } });
}
