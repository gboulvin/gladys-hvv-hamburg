import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { buildDevice } from '../src/devices/station.js';
import { CONFIG, NOW, createFakeFetch } from './helpers.js';

function setup(overrides = {}) {
  const gladys = createFakeGladys();
  const fake = createFakeFetch(overrides.fetch);
  const clock = { now: NOW };
  const service = createService(gladys, { fetchImpl: fake.fetch, now: () => clock.now });
  service.setConfig({ ...CONFIG, ...overrides.config });
  return { gladys, fake, clock, service };
}

test('the station device carries name, min, max, read_only and has_feedback on every feature', () => {
  const gladys = createFakeGladys();
  const device = buildDevice(gladys, { id: 'Master:10950', name: 'Hauptbahnhof' });
  assert.equal(device.name, 'HVV Hauptbahnhof');
  assert.equal(device.features.length, 3);
  for (const feature of device.features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.name}: ${key} is missing`);
    }
  }
});

test('the external id is built from the HVV station id', () => {
  const gladys = createFakeGladys();
  const a = buildDevice(gladys, { id: 'Master:10950', name: 'A' });
  const b = buildDevice(gladys, { id: 'Master:10950', name: 'Renamed' });
  assert.equal(a.external_id, b.external_id, 'a rename keeps the device');
});

test('scan publishes nothing until the account and the station are filled in', async () => {
  const { service, fake } = setup({ config: { password: '' } });
  assert.deepEqual(await service.scan(), []);
  assert.equal(fake.calls.length, 0);
});

test('scan resolves the best matching station into one device', async () => {
  const { service, fake } = setup();
  const devices = await service.scan();
  assert.equal(devices.length, 1);
  assert.equal(devices[0].name, 'HVV Hauptbahnhof');
  assert.equal(fake.calls[0].body.maxList, 1);
});

test('scan fails clearly when no station matches', async () => {
  const { service } = setup({ fetch: { stations: [] } });
  await assert.rejects(service.scan(), /No HVV station found/);
});

test('poll publishes the next departure, its delay and its line', async () => {
  const { service, gladys } = setup();
  const [device] = await service.scan();
  assert.equal(await service.poll(device), true);
  const byFeature = Object.fromEntries(
    gladys.fake.states.map((s) => [s.device_feature_external_id.split(':').at(-1), s]),
  );
  assert.equal(byFeature.next_departure.state, 3);
  assert.equal(byFeature.delay.state, 0);
  assert.equal(byFeature.next_line.text, 'U1 → Norderstedt Mitte');
});

test('poll applies the user interval by skipping the polls in between', async () => {
  const { service, fake, clock } = setup();
  const [device] = await service.scan();
  await service.poll(device);
  const reads = () => fake.calls.filter((c) => c.endpoint === 'departureList').length;
  clock.now += 60_000;
  assert.equal(await service.poll(device), false, 'one minute later: skipped');
  clock.now += 60_000;
  assert.equal(await service.poll(device), true, 'two minutes later: read');
  assert.equal(reads(), 2);
});

test('poll ignores a device that is not the configured station', async () => {
  const { service } = setup();
  await service.scan();
  assert.equal(await service.poll({ external_id: 'other' }), false);
});

test('a delayed and a cancelled departure each fire their trigger once', async () => {
  const { service, gladys, clock, fake } = setup();
  const [device] = await service.scan();
  await service.poll(device);
  const keys = () => gladys.fake.sceneEvents.map((e) => e.key);
  assert.deepEqual(keys().sort(), ['departure_cancelled', 'departure_delayed']);
  const delayed = gladys.fake.sceneEvents.find((e) => e.key === 'departure_delayed');
  assert.equal(delayed.data.line, '6');
  assert.equal(delayed.data.delay, 8);
  assert.equal(delayed.data.transport, 'bus');

  // Two minutes later the same departures are two minutes closer.
  clock.now += 120_000;
  fake.departures = fake.departures.map((d) => ({ ...d, timeOffset: d.timeOffset - 2 }));
  await service.poll(device);
  assert.equal(gladys.fake.sceneEvents.length, 2, 'the same departures fire nothing again');
});

test('a delay under the threshold fires nothing', async () => {
  const { service, gladys } = setup({ config: { delay_threshold: 10 }, fetch: {} });
  const [device] = await service.scan();
  await service.poll(device);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    ['departure_cancelled'],
  );
});

test('departures serve a short cache, and `force` reads again', async () => {
  const { service, fake, clock } = setup();
  await service.departures();
  await service.departures();
  const reads = () => fake.calls.filter((c) => c.endpoint === 'departureList').length;
  assert.equal(reads(), 1);
  await service.departures({ force: true });
  assert.equal(reads(), 2);
  clock.now += 60_000;
  await service.departures();
  assert.equal(reads(), 3);
});

test('testConnection answers in four languages', async () => {
  const { service } = setup();
  const message = await service.testConnection();
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /Hauptbahnhof/);
  }
});

test('the default config is not configured', () => {
  assert.equal(createService(createFakeGladys()).isConfigured(), false);
  assert.equal(normalizeConfig().station_name, '');
});
