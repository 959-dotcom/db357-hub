/** Dark DB357 page for a direct visit to a desk handoff. No external assets. */

const LOGO = `<svg class="mark" width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
<rect x="1" y="1" width="34" height="34" rx="9" fill="#060709" stroke="#D4AF37"/>
<text x="18" y="15.5" text-anchor="middle" fill="#E5C158" font-size="7.5" font-family="ui-sans-serif, sans-serif" letter-spacing="1.6">DB</text>
<text x="18" y="26" text-anchor="middle" fill="#F5F5F7" font-size="8" font-family="ui-sans-serif, sans-serif" letter-spacing="0.8">357</text>
</svg>`;

const STYLE = `:root{color-scheme:dark}
html,body{margin:0;min-height:100%;background:#060709;color:#F5F5F7}
body{min-height:100vh;display:grid;place-items:center;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
.glow{position:fixed;inset:0;pointer-events:none;background:radial-gradient(900px 480px at 50% -8%,rgba(212,175,55,.16),transparent 58%)}
main{position:relative;width:min(420px,calc(100% - 48px));text-align:center;padding:28px 8px 36px}
.mark{display:block;margin:0 auto}
.brand{margin:16px 0 0;font-size:12px;letter-spacing:.32em}
.rule{width:72px;height:1px;margin:18px auto 0;background:linear-gradient(90deg,transparent,rgba(212,175,55,.75),transparent)}
.opening{margin:22px 0 0;font-size:15px;letter-spacing:.04em}
.spin{width:22px;height:22px;margin:22px auto 0;border-radius:999px;border:1.5px solid rgba(212,175,55,.28);border-top-color:#D4AF37;animation:hub-spin .8s linear infinite}
@keyframes hub-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.spin{animation:none;border-color:#D4AF37}}
button{margin-top:22px;border:0;border-radius:999px;background:#D4AF37;color:#060709;padding:.75rem 1.15rem;font:inherit;font-size:12px;letter-spacing:.16em;text-transform:uppercase;cursor:pointer}
.message{margin:22px auto 0;max-width:34rem;font-size:14px;line-height:1.6}
.back{margin:22px 0 0;font-size:13px}
.back a{color:#E5C158;text-decoration:none;letter-spacing:.04em}
#stall{margin:28px 0 0;font-size:12px;letter-spacing:.12em}
#stall a{color:#8E929F;text-decoration:none}`;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function shell(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<title>${title}</title>
<style>${STYLE}</style>
</head>
<body>
<div class="glow" aria-hidden="true"></div>
<main>
${LOGO}
<p class="brand">DB357</p>
<div class="rule" aria-hidden="true"></div>
${body}
</main>
</body>
</html>`;
}

export function handoffContentSecurityPolicy(action: string): string {
  const origin = new URL(action).origin;
  return `default-src 'none'; base-uri 'none'; form-action ${origin}; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:`;
}

export function brandedHandoffDocument({ token, action, name }: { token: string; action: string; name: string }): string {
  const safeToken = escapeHtml(token);
  const safeAction = escapeHtml(action);
  const safeName = escapeHtml(name);
  return shell(
    `Opening ${safeName}`,
    `<p class="opening">Opening ${safeName}…</p>
<div class="spin" aria-hidden="true"></div>
<form method="post" action="${safeAction}">
<input type="hidden" name="token" value="${safeToken}">
<noscript><button type="submit">Continue to ${safeName}</button></noscript>
</form>
<script>document.forms[0].submit();setTimeout(function(){var el=document.getElementById("stall");if(el)el.hidden=false;},6000)</script>
<p id="stall" hidden><a href="/dashboard">Return to the desk</a></p>`,
  );
}

export function brandedHandoffError({ title, message, status }: { title: string; message: string; status: number }): Response {
  const body = shell(
    escapeHtml(title),
    `<p class="opening">${escapeHtml(title)}</p>
<p class="message">${escapeHtml(message)}</p>
<p class="back"><a href="/dashboard">Back to the desk</a></p>`,
  );
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
      "x-robots-tag": "noindex",
      "content-security-policy":
        "default-src 'none'; base-uri 'none'; form-action 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:",
    },
  });
}
