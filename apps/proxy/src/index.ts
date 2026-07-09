import { extractRecipe } from "./parse";
import { assertSafeRecipeUrl } from "./urlSafety";

const FETCH_TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024; // 5MB — recipe pages are small; bail on anything huge

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS_HEADERS });
    }
    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405);
    }

    const targetUrl = new URL(request.url).searchParams.get("url");
    if (!targetUrl) {
      return json({ error: "Missing required 'url' query parameter" }, 400);
    }

    let safeUrl: URL;
    try {
      safeUrl = assertSafeRecipeUrl(targetUrl);
    } catch (err) {
      return json({ error: (err as Error).message }, 400);
    }

    let html: string;
    try {
      html = await fetchPageHtml(safeUrl);
    } catch (err) {
      return json({ error: `Could not fetch the page: ${(err as Error).message}` }, 502);
    }

    const recipe = extractRecipe(html, safeUrl.toString());
    if (!recipe) {
      return json({ error: "No recipe could be extracted from this page" }, 422);
    }

    return json({ recipe, source: "proxy" }, 200);
  },
};

async function fetchPageHtml(url: URL): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        // A realistic browser UA — some sites block the default fetch UA outright.
        "User-Agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
    });

    if (!response.ok) {
      throw new Error(`Upstream responded with ${response.status}`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("html")) {
      throw new Error(`Unexpected content-type: ${contentType}`);
    }

    const contentLength = Number(response.headers.get("content-length") ?? 0);
    if (contentLength > MAX_RESPONSE_BYTES) {
      throw new Error("Page is too large");
    }

    return await response.text();
  } finally {
    clearTimeout(timeout);
  }
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}
