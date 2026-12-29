type ServiceAccount = {
  client_email: string;
  private_key: string;
  project_id: string;
};

export type ChatFcmPayload = {
  title: string;
  body: string;
  href: string;
  tipo: "chat";
  entityId: string;
  tag: string;
};

function b64url(input: string | ArrayBuffer): string {
  const bytes =
    typeof input === "string"
      ? new TextEncoder().encode(input)
      : new Uint8Array(input);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function importPkcs8(pem: string): Promise<CryptoKey> {
  const cleaned = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  const raw = Uint8Array.from(atob(cleaned), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey(
    "pkcs8",
    raw,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

async function getGoogleAccessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );
  const unsigned = `${header}.${claim}`;
  const key = await importPkcs8(sa.private_key);
  const sig = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned)
  );
  const jwt = `${unsigned}.${b64url(sig)}`;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`OAuth token failed: ${await tokenRes.text()}`);
  }
  const json = (await tokenRes.json()) as { access_token: string };
  return json.access_token;
}

export function firebaseServiceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const sa = JSON.parse(raw) as ServiceAccount;
    if (!sa.client_email || !sa.private_key || !sa.project_id) return null;
    return sa;
  } catch {
    console.error("[chat-fcm] FIREBASE_SERVICE_ACCOUNT_JSON non valido");
    return null;
  }
}

export async function sendChatFcm(
  tokens: string[],
  payload: ChatFcmPayload
): Promise<{ pushed: number; invalid: string[] }> {
  const sa = firebaseServiceAccount();
  if (!sa || tokens.length === 0) return { pushed: 0, invalid: [] };
  const accessToken = await getGoogleAccessToken(sa);
  let pushed = 0;
  const invalid: string[] = [];
  for (const token of tokens) {
    const res = await fetch(
      `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: {
            token,
            notification: {
              title: payload.title,
              body: payload.body,
            },
            data: {
              title: payload.title,
              body: payload.body,
              href: payload.href,
              tipo: payload.tipo,
              entityId: payload.entityId,
              tag: payload.tag,
            },
            android: {
              priority: "HIGH",
              ttl: "86400s",
              notification: {
                channelId: "chat",
                sound: "default",
                defaultVibrateTimings: true,
                notificationCount: 1,
                tag: payload.tag,
              },
            },
            apns: {
              headers: {
                "apns-priority": "10",
                "apns-push-type": "alert",
              },
              payload: {
                aps: {
                  alert: { title: payload.title, body: payload.body },
                  sound: "default",
                  badge: 1,
                  "thread-id": payload.tag,
                },
              },
            },
            webpush: {
              headers: { Urgency: "high", TTL: "86400" },
              notification: {
                title: payload.title,
                body: payload.body,
                icon: "/haccp-campo/icon-192.png",
                tag: payload.tag,
                renotify: true,
              },
              fcmOptions: { link: payload.href },
            },
          },
        }),
      }
    );
    if (res.ok) {
      pushed += 1;
      continue;
    }
    const text = await res.text();
    if (res.status === 404 || text.includes("UNREGISTERED") || text.includes("NOT_FOUND")) {
      invalid.push(token);
    } else {
      console.error("[chat-fcm]", res.status, text.slice(0, 300));
    }
  }
  return { pushed, invalid };
}
