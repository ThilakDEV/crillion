function getTodayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const date = url.searchParams.get("date") ?? getTodayUTC();

  const slateJson = await env.CRILLION_KV.get(`slate:${date}`);
  if (!slateJson) {
    return Response.json({ error: `No slate published for ${date}` }, { status: 404 });
  }

  return new Response(slateJson, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
};