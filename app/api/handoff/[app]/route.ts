import { NextResponse } from "next/server";
import { isHandoffApp, issueHandoff } from "@/lib/handoffIssue";
import { originBlock } from "@/lib/http";

export const runtime = "nodejs";

const PRIVATE = {
  "cache-control": "no-store",
  "referrer-policy": "no-referrer",
};

function reply(body: unknown, status: number) {
  return NextResponse.json(body, { status, headers: PRIVATE });
}

export async function POST(request: Request, context: { params: Promise<{ app: string }> }) {
  const { app } = await context.params;
  if (!isHandoffApp(app)) return reply({ error: "Unknown desk." }, 404);

  const blocked = originBlock(request);
  if (blocked) {
    blocked.headers.set("cache-control", "no-store");
    blocked.headers.set("referrer-policy", "no-referrer");
    return blocked;
  }

  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site.toLowerCase() !== "same-origin") {
    return reply({ error: "Cross-origin request refused." }, 403);
  }

  const issued = await issueHandoff(app);
  if (issued.ok) return reply({ action: issued.action, token: issued.token, name: issued.name }, 200);
  if (issued.kind === "login") return reply({ redirect: "/login" }, 401);
  if (issued.kind === "mfa") return reply({ redirect: "/login?mfa=1" }, 401);
  return reply({ error: issued.message }, issued.kind === "unconfigured" ? 503 : 403);
}
