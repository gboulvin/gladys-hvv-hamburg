// -----------------------------------------------------------------------------
// Client of the HVV "Geofox" GTI web service (cloud). The service is public
// but needs an API account (user + password) requested from the HVV: every
// request is a JSON POST signed with an HMAC-SHA1 of its body, keyed with the
// password. The password itself is never sent nor logged.
// -----------------------------------------------------------------------------

import { createHmac } from 'node:crypto';

export const GTI_BASE_URL = 'https://gti.geofox.de/gti/public';
// Version of the GTI protocol the payloads below are written for.
const GTI_VERSION = 58;
const REQUEST_TIMEOUT_MS = 10_000;
const HVV_TIME_ZONE = 'Europe/Berlin';

// How the GTI `simpleType` of a line reads here: the values of the
// `transport` filter of the scene triggers.
const TRANSPORTS = { BUS: 'bus', TRAIN: 'train', SHIP: 'ferry' };

export class HvvError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'HvvError';
    this.code = code;
  }
}

/** Base64 HMAC-SHA1 of the request body: the `geofox-auth-signature` header. */
export function signBody(body, password) {
  return createHmac('sha1', password).update(body).digest('base64');
}

// Date formatters hold native memory the GC does not see: build this one once
// and reuse it, instead of at every call.
const GTI_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: HVV_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Date and time as the GTI expects them (`dd.MM.yyyy`, `HH:mm`, Hamburg time). */
export function formatGtiTime(date) {
  const parts = Object.fromEntries(
    GTI_TIME_FORMAT.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return {
    date: `${parts.day}.${parts.month}.${parts.year}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

/**
 * Turn a GTI departure into the shape used everywhere else.
 * `timeOffset` is the planned departure in minutes after the requested time,
 * `delay` the real-time delay in seconds.
 */
export function normalizeDeparture(raw, { now, offsetMinutes }) {
  const delay = Math.max(0, Math.round((raw.delay ?? 0) / 60));
  const plannedIn = offsetMinutes + (raw.timeOffset ?? 0);
  return {
    line: String(raw.line?.name ?? '?'),
    direction: String(raw.line?.direction ?? raw.directionName ?? ''),
    transport: TRANSPORTS[raw.line?.type?.simpleType] ?? 'other',
    minutes: Math.max(0, plannedIn + delay),
    delay,
    cancelled: raw.cancelled === true,
    platform: raw.platform ? String(raw.platform) : '',
    // Planned departure, to the minute: identifies a departure from one read
    // to the next whatever its delay.
    scheduled: Math.round((now + plannedIn * 60_000) / 60_000) * 60_000,
  };
}

/**
 * @param {{ username: string, password: string }} credentials
 * @param {{ fetchImpl?: typeof fetch, now?: () => number }} [options]
 */
export function createClient(
  { username, password },
  { fetchImpl = globalThis.fetch, now = Date.now } = {},
) {
  async function request(endpoint, payload) {
    const body = JSON.stringify({ language: 'en', version: GTI_VERSION, ...payload });
    let response;
    try {
      response = await fetchImpl(`${GTI_BASE_URL}/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json;charset=UTF-8',
          Accept: 'application/json',
          'geofox-auth-type': 'HmacSHA1',
          'geofox-auth-user': username,
          'geofox-auth-signature': signBody(body, password),
        },
        body,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      throw new HvvError(`HVV service unreachable: ${err.message}`, 'NETWORK');
    }
    if (!response.ok) {
      throw new HvvError(`HVV service answered HTTP ${response.status}`, `HTTP_${response.status}`);
    }
    const json = await response.json();
    if (json.returnCode && json.returnCode !== 'OK') {
      throw new HvvError(
        `${json.returnCode}: ${json.errorText ?? 'request refused'}`,
        json.returnCode,
      );
    }
    return json;
  }

  return {
    request,

    /** Stations matching a name, best match first. */
    async findStations(name, maxList = 5) {
      const json = await request('checkName', {
        theName: { name, type: 'STATION' },
        maxList,
        maxDistance: 0,
      });
      return (json.results ?? [])
        .filter((result) => result.type === 'STATION' && result.id)
        .map((result) => ({
          id: String(result.id),
          name: String(result.name),
          city: result.city ?? '',
        }));
    },

    /** Next departures of a station, with the walking time already skipped. */
    async departures(stationId, { limit = 5, offsetMinutes = 0 } = {}) {
      const at = now();
      const json = await request('departureList', {
        station: { id: stationId, type: 'STATION' },
        time: formatGtiTime(new Date(at + offsetMinutes * 60_000)),
        maxList: limit,
        maxTimeOffset: 180,
        allStationsInChangingNode: true,
        useRealtime: true,
      });
      return (json.departures ?? [])
        .map((raw) => normalizeDeparture(raw, { now: at, offsetMinutes }))
        .sort((a, b) => a.minutes - b.minutes)
        .slice(0, limit);
    },
  };
}
