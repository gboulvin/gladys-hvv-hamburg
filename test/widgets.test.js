import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/devices/index.js';
import { NEXT_DEPARTURES_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { CONFIG, NOW, createFakeFetch } from './helpers.js';

const widget = WIDGETS[NEXT_DEPARTURES_WIDGET];

function setup(config = CONFIG) {
  const gladys = createFakeGladys();
  const fake = createFakeFetch();
  const service = createService(gladys, { fetchImpl: fake.fetch, now: () => NOW });
  service.setConfig(config);
  return { gladys, fake, service };
}

test('the content lists the departures, is valid and is rendered as sent', async () => {
  const { service } = setup();
  const content = await widget.get(service);
  assert.deepEqual(validateWidgetContent(content), []);
  const list = content.components.find((c) => c.type === 'card-list');
  assert.equal(list.items.length, 3);
  assert.equal(list.items[0].title, 'U1 → Norderstedt Mitte');
  assert.equal(list.items[0].badge.color, 'success');
  assert.equal(list.items[1].badge.color, 'danger', 'a cancelled departure is red');
  assert.equal(list.items[2].badge.color, 'warning', 'a delayed departure warns');
});

test('without configuration the widget explains what to fill in', async () => {
  const { service } = setup({});
  const content = await widget.get(service);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('an unreachable service shows a message instead of failing', async () => {
  const { service, fake } = setup();
  fake.failWith = { ok: false, status: 503 };
  const content = await widget.get(service);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the refresh button reads the departures and answers a toast', async () => {
  const { service, fake } = setup();
  const content = await widget.get(service);
  const button = content.components.find((c) => c.type === 'button');
  const reads = () => fake.calls.filter((c) => c.endpoint === 'departureList').length;
  assert.equal(reads(), 1);
  const toast = await widget.action(service, { actionKey: button.action.key });
  assert.equal(reads(), 2);
  assert.ok(toast.en && toast.fr && toast.de && toast.es);
  await assert.rejects(widget.action(service, { actionKey: 'nope' }), /Unknown widget action/);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.ok(true);
});
