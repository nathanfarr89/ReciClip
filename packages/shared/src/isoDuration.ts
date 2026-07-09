/**
 * Parses a schema.org ISO-8601 duration (e.g. "PT1H30M", "PT45M") into whole
 * minutes. Recipe sites only ever use the time-of-day portion (hours/minutes/
 * seconds), so days/months/years are ignored.
 */
export function parseIsoDurationToMinutes(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const match = /^P(?:\d+D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value.trim());
  if (!match) return undefined;

  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  const total = hours * 60 + minutes + Math.round(seconds / 60);

  return total > 0 ? total : undefined;
}
