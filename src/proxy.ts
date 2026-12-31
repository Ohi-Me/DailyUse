import { NextResponse, type NextRequest } from "next/server";
import { isPage } from "@/lib/pages";

/**
 * An address with one part that is no page gets a real "404 Not Found". Without this it is answered by the page for all
 * tools, which has already said "200 OK" by the time it finds out that there is no such tool.
 */
export function proxy(req: NextRequest) {
  if (isPage(req.nextUrl.pathname)) return NextResponse.next();
  return NextResponse.rewrite(new URL("/not/a/page", req.url));
}

/** Only addresses with one part and no dot, so files and everything below /_next or /api are left alone. */
export const config = { matcher: ["/([^/.]+)"] };
