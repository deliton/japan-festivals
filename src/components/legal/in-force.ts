import { isDate } from "@/lib/dates";

const {
  YOIBI_OPERATOR: operator,
  YOIBI_PRIVACY_SINCE,
  YOIBI_APP_PRIVACY_SINCE,
  NEXT_PUBLIC_CONTACT: contact,
} = process.env;

export type Force = { operator: string; since: string } | null;

function inForce(since: string | undefined): Force {
  return operator && contact && since && isDate(since) ? { operator, since } : null;
}

export const SITE_FORCE = inForce(YOIBI_PRIVACY_SINCE);
export const APP_FORCE = inForce(YOIBI_APP_PRIVACY_SINCE);
