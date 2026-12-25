import { database } from "@/lib/db";
import { answer, RequestError, text } from "@/lib/request";
import { suggest } from "@/lib/suggest";

export function GET(request: Request): Response {
  return answer(request, ["q"], (params, today) => {
    const query = text(params, "q");
    if (!query) throw new RequestError("bad_parameter", "q is required", "q");
    return suggest(database(), query, today);
  });
}
