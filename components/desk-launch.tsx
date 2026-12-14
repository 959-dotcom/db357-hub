"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

const ALLOWED_HOSTS = new Set([
  "168.db357.com",
  "loan.db357.com",
  "app.db357.com",
  "check.db357.com",
  "spinlytics-db357.vercel.app",
  "www.db357.com",
  "db357.com",
]);

export function DeskLaunch({
  appKey,
  href,
  className,
  children,
  onNavigate,
}: {
  appKey: string;
  href: string;
  className?: string;
  children: ReactNode;
  onNavigate?: () => void;
}) {
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;
      busyRef.current = false;
      setBusy(false);
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  if (appKey === "aircon") {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }

  async function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event.currentTarget.target) return;
    event.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const response = await fetch(`/api/handoff/${encodeURIComponent(appKey)}`, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      });
      const body = (await response.json().catch(() => null)) as { action?: unknown; token?: unknown; redirect?: unknown } | null;
      if (response.status === 200 && body && typeof body.action === "string" && typeof body.token === "string" && allowedAction(body.action)) {
        onNavigate?.();
        postToken(body.action, body.token);
        return;
      }
      if (response.status === 401 && body && typeof body.redirect === "string" && body.redirect.startsWith("/") && !body.redirect.startsWith("//")) {
        onNavigate?.();
        window.location.assign(body.redirect);
        return;
      }
    } catch {
      // The handoff page still posts the token when this call fails.
    }
    onNavigate?.();
    window.location.assign(href);
  }

  return (
    <a href={href} className={className} aria-busy={busy} onClick={onClick}>
      {busy ? <Opening /> : children}
    </a>
  );
}

function Opening() {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className="inline-block h-3.5 w-3.5 animate-spin rounded-full border border-[#D4AF37]/30 border-t-[#D4AF37] motion-reduce:animate-none"
        aria-hidden="true"
      />
      Opening…
    </span>
  );
}

function allowedAction(action: string): boolean {
  try {
    const url = new URL(action);
    if (url.username || url.password) return false;
    const host = url.hostname.toLowerCase();
    if (url.protocol === "https:" && ALLOWED_HOSTS.has(host)) return true;
    if (process.env.NODE_ENV !== "production" && (host === "localhost" || host === "127.0.0.1")) {
      return url.protocol === "http:" || url.protocol === "https:";
    }
    return false;
  } catch {
    return false;
  }
}

function postToken(action: string, token: string) {
  const form = document.createElement("form");
  form.method = "post";
  form.action = action;
  // Coupon Desk accepts the default url-encoded body and rejects multipart.
  form.style.display = "none";
  const input = document.createElement("input");
  input.type = "hidden";
  input.name = "token";
  input.value = token;
  form.appendChild(input);
  document.body.appendChild(form);
  form.submit();
}
