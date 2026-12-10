// Imagem de pré-visualização (WhatsApp, etc.) com os dados atuais do próximo jogo.
import React from "https://esm.sh/react@18.2.0";
import { ImageResponse } from "https://deno.land/x/og_edge@0.0.6/mod.ts";

const API = "https://mjfwyldwkgdchaufpsxq.supabase.co/functions/v1/api";
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const FONT_BASE = "https://raw.githubusercontent.com/google/fonts/main/ofl/";
const FONT_FILES = [
  { name: "Barlow Condensed", file: "barlowcondensed/BarlowCondensed-Bold.ttf", weight: 700 },
  { name: "Barlow", file: "barlow/Barlow-Regular.ttf", weight: 400 },
  { name: "Barlow", file: "barlow/Barlow-SemiBold.ttf", weight: 600 },
];
let fontCache: any[] | null = null;
async function loadFonts() {
  if (fontCache) return fontCache;
  const out: any[] = [];
  await Promise.all(FONT_FILES.map(async (f) => {
    try {
      const r = await fetch(FONT_BASE + f.file);
      if (r.ok) out.push({ name: f.name, data: await r.arrayBuffer(), weight: f.weight, style: "normal" });
    } catch (_e) { /* sem esta letra: usa a de origem */ }
  }));
  if (out.length) fontCache = out;
  return out;
}
const eur = (n: number) => (Math.round((+n || 0) * 100) / 100).toFixed(2).replace(".", ",") + " €";

function lisbonToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date());
}
function fdate(s: string) {
  const [y, m, d] = String(s || "").split("-").map(Number);
  if (!y) return "";
  const dt = new Date(Date.UTC(y, m - 1, d));
  const w = DIAS[dt.getUTCDay()];
  return w.charAt(0).toUpperCase() + w.slice(1) + ", " + d + " " + MESES[m - 1];
}

export default async (req: Request) => {
  try {
    const r = await fetch(API, { method: "POST", body: JSON.stringify({ fn: "getData", args: ["", ""] }) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error);
    const d = j.data;
    const t = lisbonToday();
    const open = (d.games || []).filter((g: any) => g.status !== "closed")
      .sort((a: any, b: any) => String(a.date + a.time).localeCompare(String(b.date + b.time)));
    const gid = new URL(req.url).searchParams.get("j") || "";
    const g = (gid && (d.games || []).find((x: any) => x.id === gid)) || open.find((x: any) => x.date >= t) || open[open.length - 1];
    if (!g) throw new Error("sem jogo");
    const yes = (d.rsvp || []).filter((x: any) => x.gameId === g.id && x.status === "yes")
      .sort((a: any, b: any) => (a.at || 0) - (b.at || 0));
    const max = +g.max || 0;
    const inn = max ? yes.slice(0, max) : yes;
    const paid = inn.filter((x: any) => x.paid).length;
    const subsN = (max ? yes.length - inn.length : 0) + (d.rsvp || []).filter((x: any) => x.gameId === g.id && x.status === "maybe").length;
    const slots = max || Math.max(inn.length, 10);
    const basis = +g.total ? Math.max(inn.length, +g.min || 0, 1) : 0;
    const dur = (+g.dur || 1) === 2 ? "2 horas" : "1 hora";
    const price = +g.pp ? eur(g.pp) + " por jogador" + (basis ? ` (${basis} jogadores)` : "") : "";
    const bibs = Array.from({ length: Math.min(slots, 16) }, (_, i) => {
      const x = inn[i];
      const bg = x ? (x.paid ? "#5ee08f" : "#ff7a1a") : "transparent";
      return (
        <div key={i} style={{ display: "flex", width: 46, height: 56, borderRadius: 9, marginRight: 12, background: bg,
          border: x ? `4px solid ${bg}` : "4px solid rgba(255,255,255,.55)" }} />
      );
    });
    const fonts = await loadFonts();
    const hasBC = fonts.some((f) => f.name === "Barlow Condensed");
    const TITLE = hasBC ? "Barlow Condensed" : "sans-serif";
    const BODY = fonts.some((f) => f.name === "Barlow") ? "Barlow" : "sans-serif";
    const short = +g.min && inn.length < +g.min ? ` · faltam ${+g.min - inn.length}` : "";
    return new ImageResponse(
      (
        <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: "56px 72px",
          background: "linear-gradient(90deg,#1d3d2b 0%,#21432f 100%)", color: "#fff", fontFamily: BODY }}>
          <div style={{ display: "flex", fontSize: 32, fontWeight: 600, opacity: 0.85 }}>{d.cfg?.name || "Futebol Domingueiro"}</div>
          <div style={{ display: "flex", fontFamily: TITLE, fontSize: 104, fontWeight: 700, marginTop: 4, lineHeight: 1.0 }}>
            {fdate(g.date)}{g.time ? " · " + g.time : ""}
          </div>
          {g.place ? (
            <div style={{ display: "flex", alignItems: "center", fontSize: 42, fontWeight: 600, marginTop: 18 }}>
              <div style={{ display: "flex", width: 22, height: 22, borderRadius: 11, background: "#ff7a1a", marginRight: 16 }} />
              {g.place}
            </div>
          ) : null}
          <div style={{ display: "flex", fontSize: 32, marginTop: 12, opacity: 0.9 }}>{[dur, price].filter(Boolean).join(" · ")}</div>
          <div style={{ display: "flex", marginTop: 34 }}>{bibs}</div>
          <div style={{ display: "flex", fontFamily: TITLE, fontSize: 44, fontWeight: 700, marginTop: 26 }}>
            {`${paid}${max ? " de " + max : ""} confirmado${paid === 1 ? "" : "s"}${inn.length > paid ? " (+" + (inn.length - paid) + " por pagar)" : ""}${subsN ? " · " + subsN + " suplente" + (subsN === 1 ? "" : "s") : ""}`}
          </div>
        </div>
      ),
      { width: 1200, height: 630, fonts: fonts.length ? fonts : undefined, headers: { "Cache-Control": "public, max-age=60" } },
    );
  } catch (_e) {
    return Response.redirect(new URL("/thumb.png", req.url).toString(), 302);
  }
};

export const config = { path: "/og.png" };
