import { isDate } from "@/lib/dates";

const { YOIBI_OPERATOR: operator, YOIBI_PRIVACY_SINCE: since, NEXT_PUBLIC_CONTACT: contact } = process.env;

export const IN_FORCE = operator && contact && since && isDate(since) ? { operator, since } : null;
