import { NextResponse } from "next/server";
import { brandedHandoffError, handoffContentSecurityPolicy } from "@/lib/handoffDocument";
import { issueHandoff } from "@/lib/handoffIssue";
import { originBlock } from "@/lib/http";
import { landHandoffDocument } from "@/lib/landHandoff";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const blocked = originBlock(request);
  if (blocked) return blocked;

  const issued = await issueHandoff("land");
  if (!issued.ok) {
    if (issued.kind === "mfa") return NextResponse.redirect(new URL("/login?mfa=1", request.url));
    if (issued.kind === "login") return NextResponse.redirect(new URL("/login", request.url));
    return page(issued.message, issued.kind === "unconfigured" ? 503 : 403);
  }

  return new NextResponse(landHandoffDocument(issued.token, issued.action), {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
      "x-robots-tag": "noindex",
      "content-security-policy": handoffContentSecurityPolicy(issued.action),
    },
  });
}

function page(message: string, status: number) {
  return brandedHandoffError({ title: "Land Desk", message, status });
}
