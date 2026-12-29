import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(request: Request) {
  const auth = await getAuthContext();
  if (!auth?.isSecondFactorVerified) {
    return NextResponse.redirect(new URL("/login?redirect=/app/scarica-app", request.url));
  }

  const url = new URL(request.url);
  const origin = `${url.protocol}//${url.host}`;
  const target = `${origin}/app/dashboard`;
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
      <key>IgnoreManifestScope</key>
      <true/>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>Opuntia Industry</string>
      <key>PayloadDescription</key>
      <string>Icona Opuntia Industry sulla schermata Home. Stesso login del gestionale.</string>
      <key>PayloadDisplayName</key>
      <string>Opuntia Industry</string>
      <key>PayloadIdentifier</key>
      <string>com.opuntiaindustry.haccpcampo.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>8f2c1a90-6b44-4d2e-9c11-0a1b2c3d4e5f</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${xmlEscape(target)}</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Installa Opuntia Industry sulla Home. Non e un'app App Store: apre il gestionale.</string>
  <key>PayloadDisplayName</key>
  <string>Opuntia Industry</string>
  <key>PayloadIdentifier</key>
  <string>com.opuntiaindustry.haccpcampo</string>
  <key>PayloadOrganization</key>
  <string>Opuntia Industry</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>1a2b3c4d-5e6f-7081-92a3-b4c5d6e7f809</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/x-apple-aspen-config",
      "Content-Disposition": 'attachment; filename="OpuntiaIndustry.mobileconfig"',
      "Cache-Control": "private, no-store",
    },
  });
}
