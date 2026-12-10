// Shared test helpers: a fake HVV service (no network) and its canned data.

export const CONFIG = {
  username: 'api-user',
  password: 'api-secret',
  station_name: 'Hauptbahnhof',
  max_departures: 5,
  poll_frequency: 120,
};

export const NOW = Date.UTC(2026, 11, 10, 12, 0, 0);

const rawDeparture = (name, direction, simpleType, timeOffset, extra = {}) => ({
  line: { name, direction, type: { simpleType } },
  timeOffset,
  ...extra,
});

export const RAW_DEPARTURES = [
  rawDeparture('U1', 'Norderstedt Mitte', 'TRAIN', 3, { platform: '2' }),
  rawDeparture('6', 'Rathausmarkt', 'BUS', 5, { delay: 480 }),
  rawDeparture('62', 'Finkenwerder', 'SHIP', 9, { cancelled: true }),
];

/**
 * A `fetch` replacement answering the GTI endpoints. `calls` records the
 * requests; `departures` can be changed between two reads.
 */
export function createFakeFetch({ departures = RAW_DEPARTURES, stations } = {}) {
  const fake = {
    calls: [],
    departures,
    stations: stations ?? [
      { id: 'Master:10950', name: 'Hauptbahnhof', city: 'Hamburg', type: 'STATION' },
      { id: 'Master:1', name: 'Hauptbahnhof Süd', city: 'Hamburg', type: 'STATION' },
      { id: 'Master:2', name: 'Hauptbahnhof 1', city: 'Hamburg', type: 'ADDRESS' },
    ],
    failWith: null,
  };
  fake.fetch = async (url, init) => {
    const endpoint = url.split('/').at(-1);
    const body = JSON.parse(init.body);
    fake.calls.push({ url, endpoint, headers: init.headers, rawBody: init.body, body });
    if (fake.failWith) {
      return fake.failWith;
    }
    const payload =
      endpoint === 'checkName'
        ? { returnCode: 'OK', results: fake.stations }
        : { returnCode: 'OK', departures: fake.departures };
    return { ok: true, status: 200, json: async () => payload };
  };
  return fake;
}
