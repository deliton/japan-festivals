export function monthHref(list: string, year: number, month: number): string {
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${list}&from=${prefix}-01&to=${prefix}-${last}`;
}
