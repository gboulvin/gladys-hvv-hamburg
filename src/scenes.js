// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` field and handled
// here by key. The handlers receive the RESOLVED fields and return the declared
// scalar `outputs`. Throwing fails this action only. The scene TRIGGERS are
// fired by the poll (see src/devices/index.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const NEXT_DEPARTURE_ACTION = 'next_departure';
export const REFRESH_DEPARTURES_ACTION = 'refresh_departures';

export const SCENE_ACTIONS = {
  // The next running departure of the station, optionally of one line: the
  // outputs feed the following actions (a notification, a speech...).
  async [NEXT_DEPARTURE_ACTION](service, { fields }) {
    logger.info('Scene action next_departure');
    const { departures } = await service.departures({ force: true });
    const line = String(fields.line ?? '')
      .trim()
      .toLowerCase();
    const next = departures.find(
      (departure) => !departure.cancelled && (!line || departure.line.toLowerCase() === line),
    );
    if (!next) {
      return { found: false, line: '', direction: '', minutes: 0, delay: 0 };
    }
    return {
      found: true,
      line: next.line,
      direction: next.direction,
      minutes: next.minutes,
      delay: next.delay,
    };
  },

  // Read the departures now, without waiting for the next poll.
  async [REFRESH_DEPARTURES_ACTION](service) {
    logger.info('Scene action refresh_departures');
    const { departures } = await service.departures({ force: true });
    return { count: departures.length };
  },
};
