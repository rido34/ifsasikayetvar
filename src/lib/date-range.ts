export type ApprovedDateRange = { start: Date | null; endExclusive: Date | null };

function parseDate(value?: string): Date | null {
  if (!value) return null;
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date;
}

/** Parse inclusive calendar-date filters for published complaints. */
export function parseApprovedDateRange(from?: string, to?: string): ApprovedDateRange | null {
  const start = parseDate(from);
  const end = parseDate(to);
  if ((from && !start) || (to && !end)) return null;
  if (start && end && start.getTime() > end.getTime()) return null;
  const endExclusive = end ? new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate() + 1)) : null;
  return { start, endExclusive };
}
