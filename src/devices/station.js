// -----------------------------------------------------------------------------
// Device type: STATION. One device per configured stop, read-only, refreshed by
// polling: minutes to the next departure, its delay, and its line and
// direction as text. The scene trigger events derive from the same read.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'station';

// Scene trigger keys, as declared in the manifest `scene_triggers` field.
export const DEPARTURE_DELAYED_TRIGGER = 'departure_delayed';
export const DEPARTURE_CANCELLED_TRIGGER = 'departure_cancelled';

// Every trigger the code fires: each must be declared in the manifest, or the core
// answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = [DEPARTURE_DELAYED_TRIGGER, DEPARTURE_CANCELLED_TRIGGER];

// Feature keys, kept in one place so discovery and polling always agree.
const FEATURE = { NEXT_DEPARTURE: 'next_departure', DELAY: 'delay', NEXT_LINE: 'next_line' };

/** The external id of the station device: built from the HVV station id. */
export const stationDeviceId = (gladys, station) =>
  gladys.externalIds(DEVICE_TYPE, station.id).device;

export function buildDevice(gladys, station) {
  const ids = gladys.externalIds(DEVICE_TYPE, station.id);
  const feature = (name, key, extra) => ({
    name,
    external_id: ids.feature(key),
    read_only: true,
    has_feedback: false,
    ...extra,
  });
  return {
    name: `HVV ${station.name}`,
    external_id: ids.device,
    // Gladys polls once a minute at most; the user's own interval is applied
    // by skipping polls (see createService).
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      feature('Next departure', FEATURE.NEXT_DEPARTURE, {
        category: DEVICE_FEATURE_CATEGORIES.DURATION,
        type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
        unit: DEVICE_FEATURE_UNITS.MINUTES,
        min: 0,
        max: 1440,
        keep_history: false,
      }),
      feature('Delay', FEATURE.DELAY, {
        category: DEVICE_FEATURE_CATEGORIES.DURATION,
        type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
        unit: DEVICE_FEATURE_UNITS.MINUTES,
        min: 0,
        max: 1440,
        keep_history: true,
      }),
      feature('Next line', FEATURE.NEXT_LINE, {
        category: DEVICE_FEATURE_CATEGORIES.TEXT,
        type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
        min: 0,
        max: 0,
        keep_history: false,
      }),
    ],
  };
}

/** The states to publish for the departures just read. */
export function buildStates(gladys, station, departures) {
  const ids = gladys.externalIds(DEVICE_TYPE, station.id);
  const next = departures.find((departure) => !departure.cancelled);
  const states = [
    {
      device_feature_external_id: ids.feature(FEATURE.NEXT_LINE),
      text: next ? `${next.line} → ${next.direction}`.slice(0, 120) : '-',
    },
  ];
  if (next) {
    states.push(
      { device_feature_external_id: ids.feature(FEATURE.NEXT_DEPARTURE), state: next.minutes },
      { device_feature_external_id: ids.feature(FEATURE.DELAY), state: next.delay },
    );
  }
  return states;
}

/** The scene event data of a departure (scalars only). */
export const eventData = (departure) => ({
  line: departure.line,
  direction: departure.direction,
  transport: departure.transport,
  minutes: departure.minutes,
  delay: departure.delay,
  platform: departure.platform,
});

const SEEN_TTL_MS = 3 * 60 * 60_000;

/**
 * Remembers which departures already fired an event, so a departure that stays
 * delayed or cancelled over many polls fires once. A planned time may land one
 * minute apart from one read to the next: the neighbours count as the same.
 */
export function createEventTracker() {
  const seen = { [DEPARTURE_DELAYED_TRIGGER]: new Map(), [DEPARTURE_CANCELLED_TRIGGER]: new Map() };

  const keyOf = (departure, scheduled) => `${departure.line}|${departure.direction}|${scheduled}`;

  return {
    /**
     * The events to fire for these departures: `[{ trigger, data }]`.
     * @param {number} delayThreshold minutes of delay that make a delay worth an event
     */
    collect(departures, { now, delayThreshold }) {
      const events = [];
      for (const map of Object.values(seen)) {
        for (const [key, at] of map) {
          if (now - at > SEEN_TTL_MS) {
            map.delete(key);
          }
        }
      }
      for (const departure of departures) {
        let trigger = null;
        if (departure.cancelled) {
          trigger = DEPARTURE_CANCELLED_TRIGGER;
        } else if (departure.delay >= delayThreshold) {
          trigger = DEPARTURE_DELAYED_TRIGGER;
        }
        if (trigger) {
          const map = seen[trigger];
          const known = [-60_000, 0, 60_000].some((shift) =>
            map.has(keyOf(departure, departure.scheduled + shift)),
          );
          if (!known) {
            map.set(keyOf(departure, departure.scheduled), now);
            events.push({ trigger, data: eventData(departure) });
          }
        }
      }
      return events;
    },
  };
}
