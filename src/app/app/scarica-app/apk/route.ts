import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";

export async function GET(request: Request) {
  const auth = await getAuthContext();
  if (!auth?.isSecondFactorVerified) {
    return NextResponse.redirect(
      new URL("/login?redirect=/app/scarica-app", request.url)
    );
  }

  const apkPath = path.join(process.cwd(), "public", "haccp-campo", "HaccpCampo.apk");
  try {
    const file = await readFile(apkPath);
    return new NextResponse(file, {
      headers: {
        "Content-Type": "application/vnd.android.package-archive",
        "Content-Disposition": 'attachment; filename="OpuntiaIndustry.apk"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "APK non disponibile." }, { status: 404 });
  }
}
