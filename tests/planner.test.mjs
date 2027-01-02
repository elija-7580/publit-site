// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { parse } from 'acorn';
import { night, addresses, stops } from './fixtures/transitous.mjs';

// Temporary, while #162 holds the hash-stamped planner.js and its hundreds of callers.
// Load the actual pure declarations from its IIFE, without executing DOM, network or
// navigation code. Replace this adapter with a direct import when the module is split.
function calculations(names) {
  const js = readFileSync('routenplaner/planner.js', 'utf8');
  const program = parse(js, { ecmaVersion: 'latest' });
  const body = program.body.find(n => n.expression?.callee?.type === 'ArrowFunctionExpression').expression.callee.body.body;
  const declarations = body.filter(n => n.type === 'FunctionDeclaration' && names.includes(n.id.name) ||
    n.type === 'VariableDeclaration' && n.declarations.some(d => names.includes(d.id.name)));
  const source = declarations.map(n => js.slice(n.start, n.end)).join('\n');
  return runInNewContext(source + '\n({' + names.join(',') + '})');
}
const { ref, appQuery, delayMin, dayOf, distM, decode } =
  calculations(['ref', 'appQuery', 'delayMin', 'dayOf', 'distM', 'decode']);

test('stop IDs, coordinates and app link round trip', () => {
  assert.equal(ref(stops[0]), stops[0].id);
  assert.equal(ref(addresses[0]), '52.5010277,13.4207437');
  const trip = structuredClone(night);
  trip.id = 'A+/B==';
  trip.legs[0].startTime = '2026-10-06T20:56:00Z';
  const query = appQuery(trip, { ...addresses[0], name: 'A+B & C' }, stops[0]);
  assert.ok(!query.includes('+'));
  const params = new URLSearchParams(query);
  assert.equal(params.get('f'), 'A+B & C');
  assert.equal(params.get('i'), 'bA-_B');
  assert.equal(params.get('d'), String(Date.parse('2026-10-06T20:49:00Z') / 1000));
});

test('delays are elapsed minutes across midnight and daylight saving time', () => {
  assert.equal(delayMin('2026-10-07T00:01+02:00', '2026-10-06T23:54+02:00'), 7);
  assert.equal(delayMin('2026-10-25T02:05+01:00', '2026-10-25T02:55+02:00'), 10);
  assert.equal(delayMin('2026-03-29T03:04+02:00', '2026-03-29T01:58+01:00'), 6);
  assert.equal(delayMin(night.startTime, null), 0);
});

test('station dates are independent of device time', () => {
  assert.notEqual(dayOf(night.startTime, 'Europe/Vienna'), dayOf(night.endTime, 'Europe/Vienna'));
  assert.equal(dayOf(night.startTime, 'America/New_York'), dayOf(night.endTime, 'America/New_York'));
});

test('route shapes and distances use degrees, metres and longitude first', () => {
  // First walking leg of Tests/Fixtures/plan.json, itinerary 2.
  const walk = night.legs[0];
  const points = decode("}xti{A_bnw\\bFlKPY???hBLfB??ZrAfAvCzCzE??l@tA??pAcB??lEoG??~@uA??_AoB??eC}E??lEsG??lCnF??~@jB??{@lA??vLdV", 6);
  assert.equal(points.length, 32);
  const [lon, lat] = points[0];
  assert.ok(distM({ lat, lon }, walk.from) < 100);
  assert.ok(Math.abs(distM({ lat: 0, lon: 0 }, { lat: 0.001, lon: 0 }) - 111.2) < 0.1);
  assert.equal(distM(walk.from, walk.from), 0);
});
