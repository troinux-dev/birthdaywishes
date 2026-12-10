import { ImageResponse } from "next/og";
import { fetchBirthday, ogFonts } from "@/lib/server";
import { ageFor } from "@/lib/types";

export const alt = "Happy Birthday";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 300;

const BALLOONS = [
  { x: 36, y: 400, s: 110, c: "#ff5d8f" },
  { x: 150, y: 470, s: 84, c: "#ffc94a" },
  { x: 250, y: 545, s: 70, c: "#5aa7ff" },
  { x: 1050, y: 390, s: 110, c: "#a77bff" },
  { x: 950, y: 470, s: 86, c: "#4fd1b0" },
  { x: 870, y: 548, s: 66, c: "#ff8a5b" },
];
const FLAGS = ["#ff5d8f", "#ffc94a", "#4fd1b0", "#5aa7ff", "#a77bff", "#ff8a5b"];

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await fetchBirthday(slug);
  const age = b ? ageFor(b.birthDate) : 0;
  const name = b ? `${b.firstName} ${b.lastName}`.trim() : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", position: "relative",
          background: "radial-gradient(120% 90% at 20% 30%, #6b1f52 0%, #241a55 45%, #140f2b 100%)",
          color: "#fff6e4",
        }}
      >
        {/* bunting */}
        <svg width="1200" height="90" viewBox="0 0 1200 90" style={{ position: "absolute", top: 0, left: 0 }}>
          <path d="M0 6 Q600 60 1200 6" stroke="rgba(255,240,210,0.6)" strokeWidth="2" fill="none" />
          {Array.from({ length: 22 }, (_, i) => {
            const t = (i + 0.5) / 22;
            const x = t * 1200;
            const y = 6 + 54 * 4 * t * (1 - t) * 0.5;
            return <polygon key={i} points={`${x - 22},${y} ${x + 22},${y} ${x},${y + 48}`} fill={FLAGS[i % FLAGS.length]} />;
          })}
        </svg>
        {/* balloons */}
        {BALLOONS.map((p, i) => (
          <div key={i} style={{
            position: "absolute", left: p.x, top: p.y, width: p.s, height: p.s * 1.18, borderRadius: "50%", opacity: 0.95,
            background: `radial-gradient(circle at 32% 28%, #ffffffaa 0%, ${p.c} 32%, ${p.c} 70%, #00000055 100%)`,
          }} />
        ))}

        <div style={{ display: "flex", fontFamily: "DM Sans", fontSize: 24, letterSpacing: 10, color: "#f5cf7a", textTransform: "uppercase" }}>
          Today we celebrate
        </div>
        <div style={{
          display: "flex", fontFamily: "Fraunces", fontStyle: "italic", fontWeight: 800, fontSize: 132, lineHeight: 1,
          marginTop: 14, color: "#f5cf7a", textShadow: "0 6px 0 rgba(120,60,10,0.45)",
        }}>
          Happy Birthday
        </div>
        {name && (
          <div style={{ display: "flex", fontFamily: "Fraunces", fontWeight: 600, fontSize: 72, marginTop: 18 }}>
            {name}
          </div>
        )}
        {age > 0 && (
          <div style={{ display: "flex", alignItems: "center", marginTop: 26, fontFamily: "DM Sans", fontSize: 30, color: "rgba(255,246,228,0.8)" }}>
            Here’s to
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center", width: 84, height: 84, margin: "0 16px",
              borderRadius: 42, background: "radial-gradient(circle at 32% 28%, #fff1c4, #f5cf7a 45%, #d79a2b)",
              color: "#4a2600", fontFamily: "Fraunces", fontWeight: 800, fontSize: 38,
            }}>{age}</div>
            amazing years
          </div>
        )}
      </div>
    ),
    { ...size, fonts: await ogFonts() }
  );
}
