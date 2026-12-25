import { database } from "@/lib/db";
import { todayInJapan } from "@/lib/dates";
import { eventDetail } from "@/lib/queries";
import { respond } from "@/lib/request";

export async function GET(request: Request, { params }: RouteContext<"/api/v1/events/[id]">): Promise<Response> {
  const { id } = await params;
  const detail = /^\d{1,9}$/.test(id) ? eventDetail(database(), Number(id), todayInJapan()) : null;
  if (!detail) return Response.json({ error: "Not found" }, { status: 404 });
  return respond(request, () => detail);
}
