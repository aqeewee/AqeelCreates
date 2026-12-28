export interface TemporaryScheduleInput {
  temporaryEnabled: boolean;
  temporaryStatusId: string;
  temporaryStartAt: string;
  temporaryEndAt: string;
  temporaryTimezone: string;
  temporaryMessage?: string;
}

export type TemporaryScheduleState = 'disabled' | 'scheduled' | 'active' | 'expired';

export interface EvaluatedSchedule {
  state: TemporaryScheduleState;
  startUtcMs: number | null;
  endUtcMs: number | null;
  timezone: string;
  validTimezone: boolean;
}

/**
 * Validates an IANA timezone string using Intl.DateTimeFormat.
 */
export function resolveValidTimezone(tz: string | undefined): {
  timezone: string;
  valid: boolean;
} {
  const candidate = (tz ?? '').trim() || 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate });
    return { timezone: candidate, valid: true };
  } catch {
    return { timezone: 'UTC', valid: false };
  }
}

function getTimezoneOffsetMs(utcMs: number, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = formatter.formatToParts(new Date(utcMs));
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value);
    }
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  const asUtc = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second);
  return asUtc - utcMs;
}

/**
 * Converts a date or datetime string in an IANA timezone into UTC epoch ms.
 * Accepts:
 * - "YYYY-MM-DD" (uses startOfDay or endOfDay 23:59:59)
 * - "YYYY-MM-DDTHH:mm" or "YYYY-MM-DDTHH:mm:ss" (wall-clock in given timezone)
 * - Full ISO strings containing "Z" or explicit numeric offset (+/-HH:mm)
 */
export function parseZonedDateTimeToUtcMs(
  raw: string,
  timeZone: string,
  boundary: 'start' | 'end',
): number | null {
  const value = raw.trim();
  if (!value) return null;

  // Explicit UTC or numeric offset ISO string
  if (/(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }

  const dateOnlyMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dateTimeMatch = value.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/,
  );

  let year: number;
  let month: number;
  let day: number;
  let hour: number;
  let minute: number;
  let second: number;

  if (dateOnlyMatch) {
    year = Number(dateOnlyMatch[1]);
    month = Number(dateOnlyMatch[2]);
    day = Number(dateOnlyMatch[3]);
    hour = boundary === 'end' ? 23 : 0;
    minute = boundary === 'end' ? 59 : 0;
    second = boundary === 'end' ? 59 : 0;
  } else if (dateTimeMatch) {
    year = Number(dateTimeMatch[1]);
    month = Number(dateTimeMatch[2]);
    day = Number(dateTimeMatch[3]);
    hour = Number(dateTimeMatch[4]);
    minute = Number(dateTimeMatch[5]);
    second = dateTimeMatch[6] ? Number(dateTimeMatch[6]) : boundary === 'end' ? 59 : 0;
  } else {
    const fallback = Date.parse(value);
    return Number.isNaN(fallback) ? null : fallback;
  }

  const { timezone } = resolveValidTimezone(timeZone);
  const guessUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  // Two-pass offset adjustment to handle DST transitions accurately.
  const offset1 = getTimezoneOffsetMs(guessUtc, timezone);
  const pass1 = guessUtc - offset1;
  const offset2 = getTimezoneOffsetMs(pass1, timezone);
  return guessUtc - offset2;
}

export function evaluateTemporarySchedule(
  settings: TemporaryScheduleInput,
  nowMs: number,
): EvaluatedSchedule {
  const { timezone, valid } = resolveValidTimezone(settings.temporaryTimezone);

  if (!settings.temporaryEnabled || !settings.temporaryStatusId) {
    return {
      state: 'disabled',
      startUtcMs: null,
      endUtcMs: null,
      timezone,
      validTimezone: valid,
    };
  }

  const startUtcMs = parseZonedDateTimeToUtcMs(
    settings.temporaryStartAt,
    timezone,
    'start',
  );
  const endUtcMs = parseZonedDateTimeToUtcMs(
    settings.temporaryEndAt,
    timezone,
    'end',
  );

  if (startUtcMs !== null && nowMs < startUtcMs) {
    return { state: 'scheduled', startUtcMs, endUtcMs, timezone, validTimezone: valid };
  }
  if (endUtcMs !== null && nowMs > endUtcMs) {
    return { state: 'expired', startUtcMs, endUtcMs, timezone, validTimezone: valid };
  }
  return { state: 'active', startUtcMs, endUtcMs, timezone, validTimezone: valid };
}

export function formatUtcInTimezone(utcMs: number, timeZone: string): string {
  const { timezone } = resolveValidTimezone(timeZone);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(utcMs));
}

export function splitDateTimeValue(raw: string): { date: string; time: string } {
  const value = raw.trim();
  const match = value.match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/);
  if (!match) return { date: '', time: '' };
  return { date: match[1], time: match[2] ?? '' };
}

/**
 * Fetches authoritative server time from /api/time so availability calculations
 * do not rely blindly on the visitor's local browser clock.
 */
export async function fetchAuthoritativeNowMs(): Promise<{
  nowMs: number;
  source: 'server' | 'client-fallback';
}> {
  try {
    const res = await fetch('/api/time', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { now?: unknown };
      if (typeof data.now === 'number' && Number.isFinite(data.now)) {
        return { nowMs: data.now, source: 'server' };
      }
    }
  } catch {
    // Fallback cleanly if endpoint is temporarily unreachable.
  }
  return { nowMs: Date.now(), source: 'client-fallback' };
}
