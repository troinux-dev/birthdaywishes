import { ImageResponse } from "next/og";
import { fetchBirthday, ogFonts } from "@/lib/server";
import { ageOn } from "@/lib/types";
import { themeById } from "@/lib/themes";

export const alt = "Happy Birthday";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 300;

const BALLOONS = [
  { x: 36, y: 400, s: 110 },
  { x: 150, y: 470, s: 84 },
  { x: 250, y: 545, s: 70 },
  { x: 1050, y: 390, s: 110 },
  { x: 950, y: 470, s: 86 },
  { x: 870, y: 548, s: 66 },
];

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await fetchBirthday(slug);
  const age = b ? ageOn(b.birthDate, b.celebrateOn) : 0;
  const counting = b?.phase === "countdown";
  const name = b ? `${b.firstName} ${b.lastName}`.trim() : "";
  const t = themeById(b?.theme);
  const cartoon = t.og.font === "cartoon";
  const FLAGS = t.flags;
  const outline = cartoon ? { stroke: "#0b2a7a", strokeWidth: 3 } : {};

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", position: "relative",
          background: t.og.bg,
          color: t.og.text,
        }}
      >
        {/* bunting */}
        <svg width="1200" height="90" viewBox="0 0 1200 90" style={{ position: "absolute", top: 0, left: 0 }}>
          <path d="M0 6 Q600 60 1200 6" stroke="rgba(255,240,210,0.6)" strokeWidth="2" fill="none" />
          {Array.from({ length: 22 }, (_, i) => {
            const t = (i + 0.5) / 22;
            const x = t * 1200;
            const y = 6 + 54 * 4 * t * (1 - t) * 0.5;
            return <polygon key={i} points={`${x - 22},${y} ${x + 22},${y} ${x},${y + 48}`} fill={FLAGS[i % FLAGS.length]} {...outline} />;
          })}
        </svg>
        {/* balloons */}
        {BALLOONS.map((p, i) => (
          <div key={i} style={{
            position: "absolute", left: p.x, top: p.y, width: p.s, height: p.s * 1.18, borderRadius: "50%", opacity: 0.95,
            background: `radial-gradient(circle at 32% 28%, #ffffffaa 0%, ${t.balloons[i % t.balloons.length].c} 32%, ${t.balloons[i % t.balloons.length].c} 70%, #00000044 100%)`,
            border: cartoon ? "4px solid #0b2a7a" : "none",
          }} />
        ))}

        <div style={{ display: "flex", fontFamily: "DM Sans", fontSize: 24, letterSpacing: 10, color: cartoon ? "#ffffff" : t.og.accent, textTransform: "uppercase" }}>
          {counting ? (b!.daysLeft <= 1 ? "Tomorrow we celebrate" : `${b!.daysLeft} days to go`) : b?.phase === "memories" ? "Birthday memories" : "Today we celebrate"}
        </div>
        <div style={{
          display: "flex", lineHeight: 1, marginTop: 14, color: t.og.title, textShadow: t.og.titleShadow,
          ...(cartoon
            ? { fontFamily: "Luckiest Guy", fontSize: 124 }
            : { fontFamily: "Fraunces", fontStyle: "italic" as const, fontWeight: 800, fontSize: 132 }),
        }}>
          Happy Birthday
        </div>
        {name && (
          <div style={{ display: "flex", fontFamily: cartoon ? "Luckiest Guy" : "Fraunces", fontWeight: cartoon ? 400 : 600, fontSize: 72, marginTop: 18, textShadow: cartoon ? "4px 4px 0 #0b2a7a" : "none" }}>
            {name}
          </div>
        )}
        {age > 0 && (
          <div style={{ display: "flex", alignItems: "center", marginTop: 26, fontFamily: "DM Sans", fontSize: 30, color: t.og.text }}>
            Here’s to
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center", width: 84, height: 84, margin: "0 16px",
              borderRadius: 42,
              ...(cartoon
                ? { background: "#ffffff", border: "4px solid #0b2a7a", color: "#0b2a7a", fontFamily: "Luckiest Guy", fontSize: 40 }
                : { background: `radial-gradient(circle at 32% 28%, #fff3dc, ${t.og.accent} 45%, #c9862a)`, color: "#4a2600", fontFamily: "Fraunces", fontWeight: 800, fontSize: 38 }),
            }}>{age}</div>
            amazing years
          </div>
        )}
      </div>
    ),
    { ...size, fonts: await ogFonts() }
  );
}
