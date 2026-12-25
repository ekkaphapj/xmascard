import {
  clearSessionCookie,
  createSessionCookie,
  isAdminConfigured,
  isAuthenticated,
  verifyPassword,
} from "./auth";
import {
  createCard,
  deleteCard,
  getCardById,
  getCardOgImage,
  isValidCardId,
  listCards,
  normalizeCardInput,
  updateCard,
} from "./db";
import {
  renderAdminDashboardPage,
  renderAdminLoginPage,
  renderPublicLandingPage,
  renderRecipientPage,
} from "./templates";
import type { Env } from "./types";

function htmlResponse(html: string, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const isLocal = url.hostname === "127.0.0.1" || url.hostname === "localhost";
    const origin = isLocal ? url.origin : `https://${url.host}`;
    const method = request.method.toUpperCase();

    if (pathname === "/robots.txt" && method === "GET") {
      return new Response("User-agent: *\nDisallow: /admin\nDisallow: /api/\n", {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    // Root: no card creator exposed to recipients
    if (pathname === "/" && (method === "GET" || method === "HEAD")) {
      return htmlResponse(renderPublicLandingPage(origin, false), 200, {
        "Cache-Control": "no-store",
      });
    }

    // Admin login / dashboard
    if (pathname === "/admin" || pathname === "/admin/") {
      if (method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }
      if (!isAdminConfigured(env)) {
        return htmlResponse(renderAdminLoginPage({ misconfigured: true }), 503, {
          "Cache-Control": "no-store",
        });
      }
      if (!(await isAuthenticated(request, env))) {
        return htmlResponse(renderAdminLoginPage(), 200, {
          "Cache-Control": "no-store",
        });
      }
      return htmlResponse(renderAdminDashboardPage(origin), 200, {
        "Cache-Control": "no-store",
      });
    }

    if (pathname === "/admin/login" && method === "POST") {
      if (!isAdminConfigured(env)) {
        return htmlResponse(renderAdminLoginPage({ misconfigured: true }), 503);
      }
      const form = await request.formData();
      const password = String(form.get("password") ?? "");
      if (!(await verifyPassword(env, password))) {
        return htmlResponse(renderAdminLoginPage({ error: "รหัสผ่านไม่ถูกต้อง" }), 401, {
          "Cache-Control": "no-store",
        });
      }
      const cookie = await createSessionCookie(env, url);
      return new Response(null, {
        status: 303,
        headers: {
          Location: "/admin",
          "Set-Cookie": cookie,
          "Cache-Control": "no-store",
        },
      });
    }

    if (pathname === "/admin/logout" && method === "POST") {
      return new Response(null, {
        status: 303,
        headers: {
          Location: "/admin",
          "Set-Cookie": clearSessionCookie(url),
          "Cache-Control": "no-store",
        },
      });
    }

    // Admin JSON API
    if (pathname.startsWith("/api/cards")) {
      if (!isAdminConfigured(env)) {
        return jsonResponse({ error: "ADMIN_PASSWORD is not configured" }, 503);
      }
      if (!(await isAuthenticated(request, env))) {
        return jsonResponse({ error: "กรุณาเข้าสู่ระบบผู้ดูแลก่อน" }, 401);
      }

      if (pathname === "/api/cards") {
        if (method === "GET") {
          const cards = await listCards(env.DB);
          return jsonResponse({
            cards: cards.map((card) => ({
              ...card,
              url: `${origin}/${card.id}`,
              og_image_url: `${origin}/og/${card.id}.jpg?v=${card.updated_at}`,
            })),
          });
        }

        if (method === "POST") {
          let body: unknown;
          try {
            body = await request.json();
          } catch {
            return jsonResponse({ error: "รูปแบบข้อมูลไม่ถูกต้อง" }, 400);
          }

          const parsed = normalizeCardInput(body);
          if (!parsed.ok) {
            return jsonResponse({ error: parsed.error }, 400);
          }

          try {
            const card = await createCard(env.DB, parsed.data);
            return jsonResponse(
              {
                card: {
                  ...card,
                  url: `${origin}/${card.id}`,
                  og_image_url: `${origin}/og/${card.id}.jpg?v=${card.updated_at}`,
                },
              },
              201
            );
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            if (msg === "DUPLICATE_ID") {
              return jsonResponse({ error: "เลขประจำการ์ดนี้ถูกใช้งานแล้ว" }, 409);
            }
            return jsonResponse({ error: msg }, 500);
          }
        }

        return jsonResponse({ error: "Method Not Allowed" }, 405);
      }

      const apiIdMatch = pathname.match(/^\/api\/cards\/(\d{4,12})$/);
      if (apiIdMatch) {
        const cardId = apiIdMatch[1];

        if (method === "PUT") {
          let body: unknown;
          try {
            body = await request.json();
          } catch {
            return jsonResponse({ error: "รูปแบบข้อมูลไม่ถูกต้อง" }, 400);
          }
          const parsed = normalizeCardInput(body);
          if (!parsed.ok) {
            return jsonResponse({ error: parsed.error }, 400);
          }
          const updated = await updateCard(env.DB, cardId, {
            recipient_name: parsed.data.recipient_name,
            wish: parsed.data.wish,
            sender_name: parsed.data.sender_name,
            og_image: parsed.data.og_image,
          });
          if (!updated) {
            return jsonResponse({ error: "ไม่พบการ์ดนี้" }, 404);
          }
          return jsonResponse({
            card: {
              ...updated,
              url: `${origin}/${updated.id}`,
              og_image_url: `${origin}/og/${updated.id}.jpg?v=${updated.updated_at}`,
            },
          });
        }

        if (method === "DELETE") {
          const deleted = await deleteCard(env.DB, cardId);
          if (!deleted) {
            return jsonResponse({ error: "ไม่พบการ์ดนี้" }, 404);
          }
          return jsonResponse({ ok: true });
        }

        return jsonResponse({ error: "Method Not Allowed" }, 405);
      }

      return jsonResponse({ error: "Not Found" }, 404);
    }

    // Personalized LINE Open Graph JPEG image: /og/<id>.jpg
    const ogMatch = pathname.match(/^\/og\/(\d{4,12})\.(?:jpg|jpeg|png)$/);
    if (ogMatch && (method === "GET" || method === "HEAD")) {
      const cardId = ogMatch[1];
      const imageBytes = await getCardOgImage(env.DB, cardId);
      if (imageBytes && imageBytes.byteLength > 0) {
        const isPng =
          imageBytes.byteLength >= 4 &&
          imageBytes[0] === 0x89 &&
          imageBytes[1] === 0x50 &&
          imageBytes[2] === 0x4e &&
          imageBytes[3] === 0x47;
        const body =
          method === "HEAD"
            ? null
            : (imageBytes.buffer.slice(imageBytes.byteOffset, imageBytes.byteOffset + imageBytes.byteLength) as ArrayBuffer);
        return new Response(body, {
          status: 200,
          headers: {
            "Content-Type": isPng ? "image/png" : "image/jpeg",
            "Cache-Control": "public, max-age=3600, s-maxage=86400",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }

      // If card exists without stored OG blob, fall back cleanly to static og-bg.jpg
      const card = await getCardById(env.DB, cardId);
      if (!card) {
        return new Response("Not Found", { status: 404 });
      }
      const fallbackUrl = new URL("/og-bg.jpg", request.url);
      return env.ASSETS.fetch(new Request(fallbackUrl, { method }));
    }

    // Recipient card page: /<id> or /c/<id>
    const cardMatch = pathname.match(/^\/(?:c\/)?(\d{4,12})\/?$/);
    if (cardMatch && (method === "GET" || method === "HEAD")) {
      const cardId = cardMatch[1];
      if (!isValidCardId(cardId)) {
        return htmlResponse(renderPublicLandingPage(origin, true), 404, {
          "Cache-Control": "no-store",
        });
      }
      const card = await getCardById(env.DB, cardId);
      if (!card) {
        return htmlResponse(renderPublicLandingPage(origin, true), 404, {
          "Cache-Control": "no-store",
        });
      }
      return htmlResponse(renderRecipientPage(card, origin), 200, {
        "Cache-Control": "no-store",
      });
    }

    // Fall back to static assets (style.css, card.js, admin.js, *.webp, *.ttf, *.mp3, star.svg, og-bg.jpg)
    const assetRes = await env.ASSETS.fetch(request);
    if (assetRes.status !== 404) {
      return assetRes;
    }

    return htmlResponse(renderPublicLandingPage(origin, true), 404, {
      "Cache-Control": "no-store",
    });
  },
};
