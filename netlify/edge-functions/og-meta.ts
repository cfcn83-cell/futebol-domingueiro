// Faz a imagem de pré-visualização apontar para uma versão nova a cada partilha (?v=...),
// para o WhatsApp não reaproveitar uma imagem antiga.
import type { Context } from "https://edge.netlify.com";

export default async (req: Request, context: Context) => {
  const res = await context.next();
  const type = res.headers.get("content-type") || "";
  if (!type.includes("text/html")) return res;
  const url = new URL(req.url);
  const v = (url.searchParams.get("v") || String(Math.floor(Date.now() / 300000))).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24);
  const j = (url.searchParams.get("j") || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
  const html = (await res.text()).replace(
    /<meta property="og:image" content="[^"]*">/,
    `<meta property="og:image" content="https://futebol-domingueiro.netlify.app/og.png?v=${v}${j ? "&amp;j=" + j : ""}">`,
  );
  const h = new Headers(res.headers);
  h.delete("content-length");
  return new Response(html, { status: res.status, headers: h });
};

export const config = { path: ["/", "/index.html"] };
