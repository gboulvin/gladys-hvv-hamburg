import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, isConfigured, normalizeConfig } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the texts and coerces numbers sent as strings', () => {
  const config = normalizeConfig({
    username: ' me ',
    station_name: ' Hbf ',
    max_departures: '8',
    walking_time: '4',
  });
  assert.equal(config.username, 'me');
  assert.equal(config.station_name, 'Hbf');
  assert.equal(config.max_departures, 8);
  assert.equal(config.walking_time, 4);
});

test('normalizeConfig bounds the numbers like the manifest does', () => {
  const config = normalizeConfig({ max_departures: 99, poll_frequency: 5, walking_time: 'abc' });
  assert.equal(config.max_departures, 10);
  assert.equal(config.poll_frequency, 60);
  assert.equal(config.walking_time, 0);
});

test('isConfigured needs the account and the station', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(
    isConfigured(normalizeConfig({ username: 'u', password: 'p', station_name: 's' })),
    true,
  );
  assert.equal(isConfigured(normalizeConfig({ username: 'u', station_name: 's' })), false);
});
