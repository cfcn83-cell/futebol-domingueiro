// Batimento diário: faz um pedido pequeno ao Supabase para o projeto gratuito não ser posto em pausa por inatividade.
export default async () => {
  try {
    const r = await fetch("https://mjfwyldwkgdchaufpsxq.supabase.co/functions/v1/api");
    console.log("heartbeat", r.status, await r.text());
  } catch (e) {
    console.log("heartbeat falhou", String(e));
  }
  return new Response("ok");
};

export const config = { schedule: "@daily" };
