interface Env {
  AUTOSEO_WEBHOOK_SECRET?: string;
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
}

const FIREBASE_PROJECT_ID = "gen-lang-client-0364375301";

function toBase64Url(input: ArrayBuffer | Uint8Array | string): string {
  const bytes =
    typeof input === "string"
      ? new TextEncoder().encode(input)
      : input instanceof Uint8Array
      ? input
      : new Uint8Array(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem
    .replace(/-----BEGIN [A-Z ]+-----/g, "")
    .replace(/-----END [A-Z ]+-----/g, "")
    .replace(/\s+/g, "");
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    buf[i] = bin.charCodeAt(i);
  }
  return buf.buffer;
}

async function getFirestoreAccessToken(serviceAccountJson: string): Promise<string> {
  const sa = JSON.parse(serviceAccountJson);
  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = toBase64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/datastore",
      aud: sa.token_uri || "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    }),
  );
  const signingInput = `${header}.${claim}`;

  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(signingInput),
  );
  const jwt = `${signingInput}.${toBase64Url(sig)}`;

  const tokenRes = await fetch(sa.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`OAuth token exchange failed (${tokenRes.status})`);
  }
  const tokenData: any = await tokenRes.json();
  return tokenData.access_token;
}

async function verifyHmacSha256(secret: string, rawBody: string, receivedHex: string): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const expectedHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const cleanReceived = receivedHex.trim().toLowerCase().replace(/^sha256=/, "");
  if (expectedHex.length !== cleanReceived.length) return false;
  let diff = 0;
  for (let i = 0; i < expectedHex.length; i++) {
    diff |= expectedHex.charCodeAt(i) ^ cleanReceived.charCodeAt(i);
  }
  return diff === 0;
}

function slugify(input: string): string {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^\w\s\u0621-\u064A-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 100);
}

function stripHtml(html: string): string {
  return String(html || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const jsonHeaders = { "Content-Type": "application/json; charset=utf-8" };
  const secret = context.env.AUTOSEO_WEBHOOK_SECRET?.trim();

  if (!secret) {
    return new Response(
      JSON.stringify({ ok: false, error: "Webhook secret not configured" }),
      { status: 500, headers: jsonHeaders },
    );
  }

  const rawBody = await context.request.text();
  const authHeader = context.request.headers.get("authorization") || "";
  const sigHeader = context.request.headers.get("x-autoseo-signature") || "";

  const bearerValid = authHeader === `Bearer ${secret}`;
  const sigValid = sigHeader ? await verifyHmacSha256(secret, rawBody, sigHeader) : false;

  if (!bearerValid && !sigValid) {
    return new Response(
      JSON.stringify({ ok: false, error: "Unauthorized webhook request" }),
      { status: 401, headers: jsonHeaders },
    );
  }

  let payload: any = {};
  try {
    payload = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: "Invalid JSON payload" }),
      { status: 400, headers: jsonHeaders },
    );
  }

  const eventHeader = (context.request.headers.get("x-autoseo-event") || payload.event || "").toLowerCase();

  // Handle AutoSEO connection test event cleanly
  if (eventHeader === "test" || payload.event === "test") {
    return new Response(
      JSON.stringify({
        ok: true,
        url: "https://vanirgroup.com/blog",
        published_url: "https://vanirgroup.com/blog",
        message: "VANIR GROUP AutoSEO webhook verified",
      }),
      { status: 200, headers: jsonHeaders },
    );
  }

  const title = String(payload.title || "VANIR Luxury Travel Editorial").trim();
  const slug = slugify(payload.slug || title) || `autoseo-${payload.id || Date.now()}`;
  const docId = payload.id ? `autoseo_${payload.id}` : `autoseo_${slug}`;
  const content = String(payload.content_html || payload.content_markdown || "").trim();
  const plainText = stripHtml(content);
  const excerpt = String(
    payload.metaDescription || (plainText ? `${plainText.slice(0, 175)}...` : title),
  ).trim();
  const coverImageUrl =
    payload.heroImageUrl || "/images/blog-hotels-10/01-luxury-hotel-lobby.jpg";

  const rawTags: string[] = [];
  if (Array.isArray(payload.keywords)) {
    for (const k of payload.keywords) if (k) rawTags.push(String(k).trim());
  }
  if (typeof payload.wordpressTags === "string") {
    for (const t of payload.wordpressTags.split(",")) if (t.trim()) rawTags.push(t.trim());
  }
  const tags = Array.from(new Set(rawTags)).slice(0, 8);
  if (tags.length === 0) tags.push("Luxury Travel", "VANIR");

  const wordCount = plainText ? plainText.split(/\s+/).length : 600;
  const readingTime = Math.max(3, Math.round(wordCount / 220));
  const publishedIso = payload.publishedAt || payload.createdAt || new Date().toISOString();
  const updatedIso = payload.updatedAt || new Date().toISOString();
  const publishedUrl = `https://vanirgroup.com/blog/${slug}`;

  // Persist directly to Firestore blog_posts collection so it appears on BOTH vanirgroup.com/blog AND VANIR mobile app
  if (!context.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return new Response(
      JSON.stringify({ ok: false, error: "Firebase service account not configured" }),
      { status: 500, headers: jsonHeaders },
    );
  }

  try {
    const accessToken = await getFirestoreAccessToken(context.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/blog_posts/${encodeURIComponent(docId)}`;

    const firestoreDoc = {
      fields: {
        slug: { stringValue: slug },
        title: { stringValue: title },
        excerpt: { stringValue: excerpt },
        content: { stringValue: content },
        coverImageUrl: { stringValue: coverImageUrl },
        category: { stringValue: tags[0] || "Luxury Travel" },
        tags: { arrayValue: { values: tags.map((t) => ({ stringValue: t })) } },
        authorName: { stringValue: "VANIR Editorial Desk" },
        status: { stringValue: payload.status === "draft" ? "draft" : "published" },
        metaTitle: { stringValue: `${title} | VANIR GROUP` },
        metaDescription: { stringValue: excerpt.slice(0, 160) },
        focusKeyword: { stringValue: tags[0] || "luxury travel" },
        readingTime: { integerValue: String(readingTime) },
        source: { stringValue: "autoseo" },
        autoseoId: { stringValue: String(payload.id || "") },
        languageCode: { stringValue: String(payload.languageCode || "en") },
        createdAt: { timestampValue: new Date(publishedIso).toISOString() },
        updatedAt: { timestampValue: new Date(updatedIso).toISOString() },
      },
    };

    const writeRes = await fetch(firestoreUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(firestoreDoc),
    });

    if (!writeRes.ok) {
      const errTxt = await writeRes.text();
      return new Response(
        JSON.stringify({ ok: false, error: `Firestore write failed (${writeRes.status})`, details: errTxt.slice(0, 300) }),
        { status: 502, headers: jsonHeaders },
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        id: docId,
        slug,
        url: publishedUrl,
        published_url: publishedUrl,
      }),
      { status: 200, headers: jsonHeaders },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || "Webhook processing failed" }),
      { status: 500, headers: jsonHeaders },
    );
  }
}

export async function onRequestGet(): Promise<Response> {
  return new Response(
    JSON.stringify({ ok: true, endpoint: "VANIR AutoSEO Webhook", method: "POST" }),
    { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } },
  );
}
