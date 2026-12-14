import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

export const POST = handleApiRoute(async () => {
  await clearSessionCookie();
  return NextResponse.json({ success: true });
});
