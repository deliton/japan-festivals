import { database } from "@/lib/db";
import { eventDetail } from "@/lib/queries";
import { answer, RequestError } from "@/lib/request";

export async function GET(request: Request, { params }: RouteContext<"/api/v1/events/[id]">): Promise<Response> {
  const { id } = await params;
  return answer(request, [], (_, today) => {
    const detail = /^\d{1,12}$/.test(id) ? eventDetail(database(), Number(id), today) : null;
    if (!detail) throw new RequestError("not_found", "There is no such event");
    return detail;
  });
}
