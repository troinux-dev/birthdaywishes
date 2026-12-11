import { ImageResponse } from "next/og";
import { fetchBirthday, ogFonts } from "@/lib/server";
import { themeById } from "@/lib/themes";
import { SITE_DOMAIN } from "@/lib/site";

export const revalidate = 300;

/** A 1080×1920 picture for Instagram (and WhatsApp/Facebook) stories. The link goes on as a link sticker. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await fetchBirthday(slug);
  if (!b) return new Response("Not found", { status: 404 });
  const t = themeById(b.theme);
  const cartoon = t.og.font === "cartoon";
  const counting = b.phase === "countdown";
  const host = SITE_DOMAIN || "wishwellhq.vercel.app";
  const kicker = counting ? (b.daysLeft <= 1 ? "Tomorrow we celebrate" : `${b.daysLeft} days to go`) : b.phase === "memories" ? "Birthday memories" : "Today we celebrate";
  const balloons = [
    { x: 40, y: 1300, s: 190 }, { x: 230, y: 1440, s: 150 }, { x: 800, y: 1290, s: 200 }, { x: 650, y: 1450, s: 140 },
  ];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", position: "relative", background: t.og.bg, color: t.og.text }}>
        <svg width="1080" height="200" viewBox="0 0 1080 200" style={{ position: "absolute", top: 0, left: 0 }}>
          <path d="M0 10 Q540 110 1080 10" stroke="rgba(255,240,210,0.6)" strokeWidth="3" fill="none" />
          {Array.from({ length: 14 }, (_, i) => {
            const p = (i + 0.5) / 14, x = p * 1080, y = 10 + 100 * 4 * p * (1 - p) * 0.5;
            return <polygon key={i} points={`${x - 34},${y} ${x + 34},${y} ${x},${y + 76}`} fill={t.flags[i % t.flags.length]} />;
          })}
        </svg>
        {balloons.map((p, i) => (
          <div key={i} style={{ position: "absolute", left: p.x, top: p.y, width: p.s, height: p.s * 1.18, borderRadius: "50%",
            background: `radial-gradient(circle at 32% 28%, #ffffffaa 0%, ${t.balloons[i % t.balloons.length].c} 32%, ${t.balloons[i % t.balloons.length].c} 70%, #00000044 100%)` }} />
        ))}
        <div style={{ display: "flex", marginTop: 360, fontFamily: "DM Sans", fontSize: 38, letterSpacing: 12, textTransform: "uppercase", color: cartoon ? "#fff" : t.og.accent }}>{kicker}</div>
        <div style={{ display: "flex", marginTop: 30, lineHeight: 1, color: t.og.title, textShadow: t.og.titleShadow,
          ...(cartoon ? { fontFamily: "Luckiest Guy", fontSize: 150 } : { fontFamily: "Fraunces", fontStyle: "italic" as const, fontWeight: 800, fontSize: 160 }) }}>Happy</div>
        <div style={{ display: "flex", lineHeight: 1, color: t.og.title, textShadow: t.og.titleShadow,
          ...(cartoon ? { fontFamily: "Luckiest Guy", fontSize: 150 } : { fontFamily: "Fraunces", fontStyle: "italic" as const, fontWeight: 800, fontSize: 160 }) }}>Birthday</div>
        <div style={{ display: "flex", marginTop: 40, fontFamily: cartoon ? "Luckiest Guy" : "Fraunces", fontWeight: 600, fontSize: 96 }}>{b.firstName}</div>
        <div style={{ display: "flex", marginTop: 70, padding: "26px 48px", borderRadius: 999, background: "rgba(255,255,255,0.94)", color: "#1b1340", fontFamily: "DM Sans", fontWeight: 700, fontSize: 40 }}>
          {counting ? "Add your wish · it’s a surprise!" : b.phase === "memories" ? "See the wishes, photos and videos" : "Add your birthday wish today"}
        </div>
        <div style={{ display: "flex", marginTop: 28, fontFamily: "DM Sans", fontSize: 30, opacity: 0.85 }}>Tap the link · {host}</div>
      </div>
    ),
    { width: 1080, height: 1920, fonts: await ogFonts(), headers: { "cache-control": "public, max-age=300" } }
  );
}
