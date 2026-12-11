import { ImageResponse } from "next/og";
import { fetchBirthday, ogFonts } from "@/lib/server";
import { themeById } from "@/lib/themes";
import { ROOT_DOMAIN, SITE_DOMAIN } from "@/lib/site";
import QRCode from "qrcode";

/**
 * The QR code as one SVG path, built to the QR spec so phone cameras read it easily:
 * a 4-module quiet zone, whole-pixel modules (no seams) and horizontal runs merged into one rectangle each.
 */
function qrCode(text: string, target: number) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = modules.size, quiet = 4, total = n + quiet * 2;
  const px = Math.max(4, Math.floor(target / total)); // whole pixels per module
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; ) {
      if (!modules.get(x, y)) { x++; continue; }
      let run = 1;
      while (x + run < n && modules.get(x + run, y)) run++;
      d += `M${(x + quiet) * px} ${(y + quiet) * px}h${run * px}v${px}h${-run * px}z`;
      x += run;
    }
  }
  return { d, size: total * px };
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await fetchBirthday(slug);
  if (!b) return new Response("Not found", { status: 404 });
  const t = themeById(b.theme);
  const cartoon = t.og.font === "cartoon";
  const counting = b.phase === "countdown";
  const host = SITE_DOMAIN || "wishwellhq.vercel.app";
  const pageUrl = ROOT_DOMAIN ? `https://${b.slug}.${ROOT_DOMAIN}` : `https://${host}/b/${b.slug}`; // same as the share link
  const qr = qrCode(pageUrl, 640);
  const kicker = counting ? (b.daysLeft <= 1 ? "Tomorrow we celebrate" : `${b.daysLeft} days to go`) : b.phase === "memories" ? "Birthday memories" : "Today we celebrate";
  const balloons = [
    { x: 30, y: 1600, s: 170 }, { x: 200, y: 1720, s: 120 }, { x: 860, y: 1590, s: 180 }, { x: 740, y: 1730, s: 110 },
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
        <div style={{ display: "flex", marginTop: 250, fontFamily: "DM Sans", fontSize: 38, letterSpacing: 12, textTransform: "uppercase", color: cartoon ? "#fff" : t.og.accent }}>{kicker}</div>
        <div style={{ display: "flex", marginTop: 30, lineHeight: 1, color: t.og.title, textShadow: t.og.titleShadow,
          ...(cartoon ? { fontFamily: "Luckiest Guy", fontSize: 150 } : { fontFamily: "Fraunces", fontStyle: "italic" as const, fontWeight: 800, fontSize: 160 }) }}>Happy</div>
        <div style={{ display: "flex", lineHeight: 1, color: t.og.title, textShadow: t.og.titleShadow,
          ...(cartoon ? { fontFamily: "Luckiest Guy", fontSize: 150 } : { fontFamily: "Fraunces", fontStyle: "italic" as const, fontWeight: 800, fontSize: 160 }) }}>Birthday</div>
        <div style={{ display: "flex", marginTop: 40, fontFamily: cartoon ? "Luckiest Guy" : "Fraunces", fontWeight: 600, fontSize: 96 }}>{b.firstName}</div>
        <div style={{ display: "flex", marginTop: 60, padding: "22px 44px", borderRadius: 999, background: "rgba(255,255,255,0.94)", color: "#1b1340", fontFamily: "DM Sans", fontWeight: 700, fontSize: 38 }}>
          {counting ? "Add your wish · it’s a surprise!" : b.phase === "memories" ? "See the wishes, photos and videos" : "Add your birthday wish today"}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 36, padding: "10px 10px 22px", borderRadius: 36, background: "#ffffff", boxShadow: "0 24px 60px rgba(0,0,0,0.35)" }}>
          <svg width={qr.size} height={qr.size} viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges">
            <rect width={qr.size} height={qr.size} fill="#ffffff" />
            <path d={qr.d} fill="#000000" />
          </svg>
          <div style={{ display: "flex", marginTop: 0, fontFamily: "DM Sans", fontWeight: 700, fontSize: 34, color: "#1b1340" }}>Scan to {counting || b.phase === "celebration" ? "add your wish" : "open the page"}</div>
        </div>
        <div style={{ display: "flex", marginTop: 22, fontFamily: "DM Sans", fontSize: 28, opacity: 0.85 }}>{host}</div>
      </div>
    ),
    { width: 1080, height: 1920, fonts: await ogFonts(), headers: { "cache-control": "public, max-age=300" } }
  );
}
