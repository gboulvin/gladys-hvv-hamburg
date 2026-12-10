// -----------------------------------------------------------------------------
// The integration service: holds the configuration, resolves the station, reads
// the departures and publishes them. index.js (SDK wiring), the scene actions
// and the widget all go through it.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from '../config.js';
import { createClient } from '../hvv.js';
import { t } from '../texts.js';
import {
  SCENE_TRIGGER_KEYS,
  buildDevice,
  buildStates,
  createEventTracker,
  stationDeviceId,
} from './station.js';

const logger = createLogger({ name: 'hvv' });

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 120 s interval does not slip to 180 s.
const POLL_TOLERANCE_MS = 30_000;
// A read younger than this serves the widget and the scenes without a new call.
const FRESH_MS = 30_000;

export { SCENE_TRIGGER_KEYS };

/**
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {{ fetchImpl?: typeof fetch, now?: () => number }} [options]
 */
export function createService(gladys, { fetchImpl, now = Date.now } = {}) {
  let config = normalizeConfig();
  let station = null; // resolved from `station_name`, see resolveStation
  let latest = null; // { at, departures }
  let lastPoll = 0;
  const tracker = createEventTracker();

  const client = () => createClient(config, { fetchImpl, now });

  /** The station matching the configured name (the best match of the HVV). */
  async function resolveStation() {
    if (!isConfigured(config)) {
      throw new Error('The HVV account and the station are not configured yet.');
    }
    if (station?.query === config.station_name) {
      return station;
    }
    const [match] = await client().findStations(config.station_name, 1);
    if (!match) {
      throw new Error(`No HVV station found for "${config.station_name}".`);
    }
    station = { ...match, query: config.station_name };
    return station;
  }

  /** Read the departures now, remember them, fire the scene events. */
  async function read() {
    const current = await resolveStation();
    const departures = await client().departures(current.id, {
      limit: config.max_departures,
      offsetMinutes: config.walking_time,
    });
    latest = { at: now(), departures };
    const events = tracker.collect(departures, {
      now: now(),
      delayThreshold: config.delay_threshold,
    });
    for (const { trigger, data } of events) {
      // A refused event (429...) must not lose the states of this read.
      await gladys.publishSceneEvent(trigger, data).catch((err) => {
        logger.warn(`Scene event ${trigger} not published: ${err.message}`);
      });
    }
    await gladys.publishStates(buildStates(gladys, current, departures));
    return { station: current, departures };
  }

  return {
    get config() {
      return config;
    },

    setConfig(raw) {
      config = normalizeConfig(raw);
      latest = null;
    },

    isConfigured: () => isConfigured(config),

    /** The device published to Gladys: one per configured station. */
    async scan() {
      if (!isConfigured(config)) {
        return [];
      }
      return [buildDevice(gladys, await resolveStation())];
    },

    /** onPoll: read at the user's interval. Resolves true when a read ran. */
    async poll(device) {
      if (!isConfigured(config)) {
        return false;
      }
      const current = await resolveStation();
      if (device.external_id !== stationDeviceId(gladys, current)) {
        return false;
      }
      if (lastPoll && now() - lastPoll < config.poll_frequency * 1000 - POLL_TOLERANCE_MS) {
        return false;
      }
      await read();
      lastPoll = now();
      return true;
    },

    /** Departures for the widget and the scenes; `force` bypasses the short cache. */
    async departures({ force = false } = {}) {
      if (!force && latest && now() - latest.at < FRESH_MS) {
        return { station, departures: latest.departures };
      }
      return read();
    },

    /** The `test_connection` action: check the account and the station. */
    async testConnection() {
      const { station: found, departures } = await read();
      const label = found.city ? `${found.name} (${found.city})` : found.name;
      return t(
        `Connection OK: ${label}, ${departures.length} departure(s) read.`,
        `Connexion OK : ${label}, ${departures.length} départ(s) lu(s).`,
        `Verbindung OK: ${label}, ${departures.length} Abfahrt(en) gelesen.`,
        `Conexión correcta: ${label}, ${departures.length} salida(s) leída(s).`,
      );
    },
  };
}
