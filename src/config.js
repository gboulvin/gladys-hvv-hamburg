// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// `gladys-assistant-integration.json`. This module provides the defaults and
// normalizes the received object so the rest of the code never meets
// `undefined` or a number sent as a string.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  username: '',
  password: '',
  station_name: '',
  max_departures: 5,
  walking_time: 0, // minutes: departures earlier than this are of no use
  delay_threshold: 5, // minutes of delay that fire the `departure_delayed` trigger
  poll_frequency: 120, // seconds between two reads of the departures
};

const toNumber = (value, fallback, min, max) => {
  const number = Number(value ?? fallback);
  if (!Number.isFinite(number)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, number));
};

const toText = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    username: toText(raw.username),
    // A password is kept as typed: only the ends are never meaningful.
    password: toText(raw.password),
    station_name: toText(raw.station_name),
    max_departures: Math.round(toNumber(raw.max_departures, DEFAULT_CONFIG.max_departures, 1, 10)),
    walking_time: Math.round(toNumber(raw.walking_time, DEFAULT_CONFIG.walking_time, 0, 60)),
    delay_threshold: Math.round(
      toNumber(raw.delay_threshold, DEFAULT_CONFIG.delay_threshold, 1, 60),
    ),
    poll_frequency: Math.round(
      toNumber(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency, 60, 3600),
    ),
  };
}

/** True when the credentials and the station are filled in. */
export function isConfigured(config) {
  return Boolean(config.username && config.password && config.station_name);
}
