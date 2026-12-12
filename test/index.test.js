import test from 'node:test';
import assert from 'node:assert/strict';
import {
  oimlDensity,
  massToAbv,
  abvToMass,
  correctProofTemperature,
  calculateDilutionWater,
  alcoholTotals,
  T_REF_US_C,
  T_REF_EU_C,
} from '../index.js';

test('OIML R 22 reference densities match official tables at 20°C', () => {
  assert.ok(Math.abs(oimlDensity(0, T_REF_EU_C) - 998.20123) < 0.001);
  assert.ok(Math.abs(oimlDensity(1, T_REF_EU_C) - 789.239) < 0.01);
});

test('abvToMass and massToAbv round-trip accurately at 60°F and 20°C', () => {
  for (const abv of [20, 40, 45, 62.5, 80, 95]) {
    assert.ok(Math.abs(massToAbv(abvToMass(abv, T_REF_US_C), T_REF_US_C) - abv) < 1e-6);
    assert.ok(Math.abs(massToAbv(abvToMass(abv, T_REF_EU_C), T_REF_EU_C) - abv) < 1e-6);
  }
});

test('TTB Table 1 (60°F) calibration point has zero correction at 60°F', () => {
  const r = correctProofTemperature({ reading: 100, temp: 60, tempUnit: 'F', standard: 'US', scale: 'proof' });
  assert.equal(r.ok, true);
  assert.ok(Math.abs(r.trueProof - 100) < 0.01);
  assert.ok(Math.abs(r.vcf - 1) < 1e-5);
});

test('Warm sample above 60°F corrects downward (matches TTB Table 1)', () => {
  const r = correctProofTemperature({ reading: 125, temp: 72, tempUnit: 'F', standard: 'US', scale: 'proof' });
  assert.equal(r.ok, true);
  assert.ok(r.trueProof > 120.2 && r.trueProof < 120.6, `Expected ~120.4, got ${r.trueProof}`);
  assert.ok(r.vcf < 1);
});

test('Cold sample below 60°F corrects upward (matches TTB Table 1)', () => {
  const r = correctProofTemperature({ reading: 100, temp: 45, tempUnit: 'F', standard: 'US', scale: 'proof' });
  assert.equal(r.ok, true);
  assert.ok(r.trueProof > 105.0 && r.trueProof < 106.5, `Expected ~105.7, got ${r.trueProof}`);
  assert.ok(r.vcf > 1);
});

test('OIML R 22 (20°C) calibration point has zero correction at 20°C', () => {
  const r = correctProofTemperature({ reading: 45, temp: 20, tempUnit: 'C', standard: 'EU', scale: 'abv' });
  assert.equal(r.ok, true);
  assert.ok(Math.abs(r.trueAbv - 45) < 0.01);
});

test('Volumetric contraction dilution requires MORE water than naive C1V1=C2V2', () => {
  const r = calculateDilutionWater({ volume: 100, currentAbv: 62.5, targetAbv: 45, standard: 'EU' });
  assert.equal(r.ok, true);
  assert.ok(r.waterToAdd > r.naiveWater);
  assert.ok(r.contractionVolume > 0.5 && r.contractionVolume < 3.0);
});

test('alcoholTotals computes PG and LPA accurately', () => {
  const t = alcoholTotals({ volume: 53, unit: 'WG', abv: 62.5 });
  assert.ok(Math.abs(t.proofGallons - 66.25) < 1e-6);
  assert.ok(Math.abs(t.lpa - 53 * 3.785411784 * 0.625) < 1e-6);
});
