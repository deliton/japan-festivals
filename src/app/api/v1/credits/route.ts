import { listCredits } from "@/lib/credits";
import { database } from "@/lib/db";
import { answer, integer, type Params, RequestError, text } from "@/lib/request";

const MOST_IDS = 100;

function ids(params: Params): number[] | undefined {
  const asked = params.get("ids")?.split(",").filter(Boolean);
  if (!asked) return undefined;
  if (asked.length > MOST_IDS || !asked.every((id) => /^\d{1,12}$/.test(id))) {
    throw new RequestError("bad_parameter", `ids must be at most ${MOST_IDS} image ids`, "ids");
  }
  return asked.map(Number);
}

export function GET(request: Request): Response {
  return answer(request, ["q", "ids", "limit", "offset"], (params) =>
    listCredits(
      database(),
      { query: text(params, "q"), ids: ids(params) },
      integer(params, "limit", 1, 100, 24),
      integer(params, "offset", 0, 100_000, 0),
    ),
  );
}
