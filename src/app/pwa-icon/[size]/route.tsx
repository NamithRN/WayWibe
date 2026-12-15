import { ImageResponse } from "next/og";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ size: string }> }) {
  const { size: raw } = await ctx.params;
  const size = Math.min(1024, Math.max(48, Number(raw) || 512));
  const maskable = new URL(req.url).searchParams.get("maskable") === "1";
  const bars = [0.2, 0.36, 0.52, 0.32, 0.44, 0.24];
  const scale = maskable ? 0.8 : 1;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg,#ff6b81 0%,#fa2d48 45%,#a80020 100%)",
          borderRadius: maskable ? 0 : size * 0.225,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: size * 0.035 * scale }}>
          {bars.map((h, i) => (
            <div
              key={i}
              style={{
                width: size * 0.065 * scale,
                height: size * h * scale,
                borderRadius: size,
                background: "#ffffff",
                opacity: i === 2 ? 1 : 0.92,
              }}
            />
          ))}
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
