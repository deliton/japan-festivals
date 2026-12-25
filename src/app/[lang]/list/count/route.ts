import type { NextRequest } from "next/server";
import { countList } from "@/app/_data/list";
import { readAddress } from "@/components/list/address";
import { todayInJapan } from "@/lib/dates";

const HEADERS = { "Cache-Control": "public, max-age=300", "X-Robots-Tag": "noindex" };

export function GET(request: NextRequest) {
  const today = todayInJapan();
  const { address } = readAddress(Object.fromEntries(request.nextUrl.searchParams), today);
  return Response.json({ total: countList(address, today) }, { headers: HEADERS });
}
