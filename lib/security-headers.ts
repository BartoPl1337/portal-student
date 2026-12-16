export type SecurityHeadersOptions = {
  isDev?: boolean;
  isProduction?: boolean;
  convexUrl?: string;
  convexSiteUrl?: string;
};

export type HeaderEntry = {
  key: string;
  value: string;
};

function parseOrigin(rawUrl?: string): URL | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed;
    }
  } catch {
    // Nieprawidłowy adres URL ignorowany przy budowaniu CSP.
  }
  return null;
}

export function buildContentSecurityPolicy(
  options: SecurityHeadersOptions = {},
): string {
  const isDev = options.isDev ?? process.env.NODE_ENV === "development";
  const convexParsed = parseOrigin(
    options.convexUrl ?? process.env.NEXT_PUBLIC_CONVEX_URL,
  );
  const convexSiteParsed = parseOrigin(
    options.convexSiteUrl ?? process.env.NEXT_PUBLIC_CONVEX_SITE_URL,
  );

  const connectSources = new Set<string>(["'self'"]);
  if (convexParsed) {
    connectSources.add(convexParsed.origin);
    const wsProtocol = convexParsed.protocol === "https:" ? "wss:" : "ws:";
    connectSources.add(`${wsProtocol}//${convexParsed.host}`);
  } else {
    connectSources.add("https://*.convex.cloud");
    connectSources.add("wss://*.convex.cloud");
  }

  if (convexSiteParsed) {
    connectSources.add(convexSiteParsed.origin);
  } else {
    connectSources.add("https://*.convex.site");
  }

  const upgradeInsecure =
    !isDev &&
    (!convexParsed || convexParsed.protocol === "https:") &&
    (!convexSiteParsed || convexSiteParsed.protocol === "https:");

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self' data:",
    `connect-src ${Array.from(connectSources).join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  if (upgradeInsecure) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

export function buildSecurityHeaders(
  options: SecurityHeadersOptions = {},
): HeaderEntry[] {
  const isProduction =
    options.isProduction ?? process.env.NODE_ENV === "production";

  const headers: HeaderEntry[] = [
    {
      key: "Content-Security-Policy",
      value: buildContentSecurityPolicy(options),
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=()",
    },
  ];

  if (isProduction) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    });
  }

  return headers;
}
