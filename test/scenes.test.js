import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { CONFIG, NOW, createFakeFetch } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declarationOf = (key) => manifest.scene_actions.find((entry) => entry.key === key);

function setup() {
  const gladys = createFakeGladys();
  const fake = createFakeFetch();
  const service = createService(gladys, { fetchImpl: fake.fetch, now: () => NOW });
  service.setConfig(CONFIG);
  return service;
}

test('next_departure returns the next running departure as declared outputs', async () => {
  const outputs = await SCENE_ACTIONS.next_departure(setup(), { fields: {} });
  assert.deepEqual(outputs, {
    found: true,
    line: 'U1',
    direction: 'Norderstedt Mitte',
    minutes: 3,
    delay: 0,
  });
  const declared = declarationOf('next_departure').outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
});

test('next_departure filters on the line, ignoring the case', async () => {
  const outputs = await SCENE_ACTIONS.next_departure(setup(), { fields: { line: ' 6 ' } });
  assert.equal(outputs.line, '6');
  assert.equal(outputs.minutes, 13);
});

test('next_departure skips cancelled departures and answers found: false when none matches', async () => {
  const service = setup();
  const cancelled = await SCENE_ACTIONS.next_departure(service, { fields: { line: '62' } });
  assert.equal(cancelled.found, false);
  const unknown = await SCENE_ACTIONS.next_departure(service, { fields: { line: 'S99' } });
  assert.equal(unknown.found, false);
  assert.deepEqual(
    Object.keys(unknown).sort(),
    declarationOf('next_departure')
      .outputs.map((o) => o.key)
      .sort(),
  );
});

test('refresh_departures reads again and counts the departures', async () => {
  const outputs = await SCENE_ACTIONS.refresh_departures(setup());
  assert.deepEqual(outputs, { count: 3 });
});

test('every scene trigger variable is fired with matching data', async () => {
  const gladys = createFakeGladys();
  const fake = createFakeFetch();
  const service = createService(gladys, { fetchImpl: fake.fetch, now: () => NOW });
  service.setConfig(CONFIG);
  const [device] = await service.scan();
  await service.poll(device);
  for (const event of gladys.fake.sceneEvents) {
    const declared = manifest.scene_triggers.find((t) => t.key === event.key);
    assert.deepEqual(Object.keys(event.data).sort(), declared.variables.map((v) => v.key).sort());
    for (const field of declared.fields) {
      assert.ok(field.key in event.data, `filter "${field.key}" matches a data key`);
    }
  }
});
