import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

export const GET = handleApiRoute(async () => {
  const user = await getSessionUser();
  return NextResponse.json({
    user,
    session: user ? { user } : null,
  });
});
