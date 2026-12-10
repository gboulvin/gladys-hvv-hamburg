import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { HvvError, createClient, formatGtiTime, signBody } from '../src/hvv.js';
import { CONFIG, NOW, createFakeFetch } from './helpers.js';

const clientWith = (fake) => createClient(CONFIG, { fetchImpl: fake.fetch, now: () => NOW });

test('requests are signed with the HMAC-SHA1 of the body, keyed by the password', async () => {
  const fake = createFakeFetch();
  await clientWith(fake).findStations('Hauptbahnhof');
  const [call] = fake.calls;
  assert.equal(call.url, 'https://gti.geofox.de/gti/public/checkName');
  assert.equal(call.headers['geofox-auth-user'], 'api-user');
  assert.equal(call.headers['geofox-auth-type'], 'HmacSHA1');
  assert.equal(
    call.headers['geofox-auth-signature'],
    createHmac('sha1', 'api-secret').update(call.rawBody).digest('base64'),
  );
  assert.ok(!call.rawBody.includes('api-secret'), 'the password is never sent');
});

test('signBody is stable', () => {
  assert.equal(signBody('{}', 'k'), signBody('{}', 'k'));
  assert.notEqual(signBody('{}', 'k'), signBody('{}', 'other'));
});

test('findStations keeps the stations only, best match first', async () => {
  const stations = await clientWith(createFakeFetch()).findStations('Hauptbahnhof');
  assert.deepEqual(
    stations.map((s) => s.id),
    ['Master:10950', 'Master:1'],
  );
});

test('formatGtiTime uses the Hamburg time zone (CET in winter)', () => {
  assert.deepEqual(formatGtiTime(new Date(NOW)), { date: '10.12.2026', time: '13:00' });
});

test('departures are normalized, sorted and limited', async () => {
  const fake = createFakeFetch();
  const departures = await clientWith(fake).departures('Master:10950', { limit: 2 });
  assert.equal(fake.calls[0].body.maxList, 2);
  assert.equal(fake.calls[0].body.station.id, 'Master:10950');
  assert.equal(departures.length, 2);
  assert.deepEqual(
    { ...departures[0], scheduled: undefined },
    {
      line: 'U1',
      direction: 'Norderstedt Mitte',
      transport: 'train',
      minutes: 3,
      delay: 0,
      cancelled: false,
      platform: '2',
      scheduled: undefined,
    },
  );
  // Sorted by the real departure: the cancelled ferry (9) comes before the
  // delayed bus (5 planned minutes + 8 of delay = 13).
  assert.equal(departures[1].line, '62');
  assert.equal(departures[1].cancelled, true);
  const [, , bus] = await clientWith(fake).departures('Master:10950');
  assert.equal(bus.minutes, 13);
  assert.equal(bus.delay, 8);
  assert.equal(bus.transport, 'bus');
});

test('the walking time shifts the request and the minutes', async () => {
  const fake = createFakeFetch();
  const [first] = await clientWith(fake).departures('Master:10950', { offsetMinutes: 4 });
  assert.deepEqual(fake.calls[0].body.time, { date: '10.12.2026', time: '13:04' });
  assert.equal(first.minutes, 7);
});

test('a ship is a ferry, and an unknown type is "other"', async () => {
  const fake = createFakeFetch();
  const departures = await clientWith(fake).departures('Master:10950');
  assert.equal(departures.find((d) => d.line === '62').transport, 'ferry');
  fake.departures = [{ line: { name: 'X', type: { simpleType: 'AIRPLANE' } }, timeOffset: 1 }];
  const [plane] = await clientWith(fake).departures('Master:10950');
  assert.equal(plane.transport, 'other');
});

test('a refused request raises an HvvError carrying the GTI code', async () => {
  const fake = createFakeFetch();
  fake.failWith = {
    ok: true,
    status: 200,
    json: async () => ({ returnCode: 'ERROR_COMM', errorText: 'Authentication failure' }),
  };
  await assert.rejects(clientWith(fake).findStations('x'), (err) => {
    assert.ok(err instanceof HvvError);
    assert.equal(err.code, 'ERROR_COMM');
    assert.match(err.message, /Authentication failure/);
    return true;
  });
});

test('HTTP errors and network failures raise an HvvError', async () => {
  const fake = createFakeFetch();
  fake.failWith = { ok: false, status: 503 };
  await assert.rejects(clientWith(fake).findStations('x'), { code: 'HTTP_503' });
  const offline = createClient(CONFIG, {
    fetchImpl: async () => {
      throw new Error('ECONNRESET');
    },
  });
  await assert.rejects(offline.findStations('x'), { code: 'NETWORK' });
});
