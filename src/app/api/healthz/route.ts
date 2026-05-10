export const runtime = "edge";

export async function GET() {
  return new Response(
    JSON.stringify({
      ok: true,
      service: "hillsofhems",
      timestamp: new Date().toISOString(),
    }),
    {
      status: 200,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
      },
    },
  );
}
