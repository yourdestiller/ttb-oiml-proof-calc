#!/usr/bin/env node
import { correctProofTemperature, calculateDilutionWater } from '../index.js';

const args = process.argv.slice(2);
if (!args.length || args.includes('-h') || args.includes('--help')) {
  console.log(`ttb-oiml-proof-calc — TTB Table 1 (60°F) & OIML R 22 (20°C) CLI

Usage:
  proof-calc <reading> <temp> [F|C] [US|EU] [proof|abv]
  proof-calc dilute <volume> <currentAbv> <targetAbv> [US|EU]

Examples:
  proof-calc 125 72 F US proof      # 125 apparent proof at 72°F (US TTB Table 1)
  proof-calc 62.5 22 C EU abv       # 62.5% apparent ABV at 22°C (OIML R 22)
  proof-calc dilute 200 62.5 45 US  # Contraction-corrected water to proof 200 units from 62.5% to 45% ABV

Free web calculator: https://www.yourdistillery.com/proof-temperature-correction-calculator`);
  process.exit(0);
}

if (args[0] === 'dilute') {
  const [, vol, a1, a2, std = 'US'] = args;
  const r = calculateDilutionWater({ volume: Number(vol), currentAbv: Number(a1), targetAbv: Number(a2), standard: std });
  if (!r.ok) { console.error('Error:', r.error); process.exit(1); }
  console.log(`Water to add (OIML R 22): ${r.waterToAdd.toFixed(3)} (naive: ${r.naiveWater.toFixed(3)})`);
  console.log(`Final volume:             ${r.finalVolume.toFixed(3)} (contraction: ${r.contractionVolume.toFixed(3)} / ${r.contractionPct.toFixed(2)}%)`);
  process.exit(0);
}

const [reading, temp, tempUnit = 'F', standard = 'US', scale = 'proof'] = args;
const r = correctProofTemperature({ reading: Number(reading), temp: Number(temp), tempUnit, standard, scale });
if (!r.ok) { console.error('Error:', r.error); process.exit(1); }
console.log(`Standard:   ${r.standard} (ref ${r.tRefF.toFixed(1)}°F / ${r.tRefC.toFixed(2)}°C)`);
console.log(`Apparent:   ${r.appProof.toFixed(2)} Proof (${r.appAbv.toFixed(2)}% ABV) at ${r.tF.toFixed(1)}°F / ${r.tC.toFixed(2)}°C`);
console.log(`True:       ${r.trueProof.toFixed(2)} Proof (${r.trueAbv.toFixed(2)}% ABV)`);
console.log(`VCF:        ${r.vcf.toFixed(5)} | Density @ temp: ${r.densityAtTemp.toFixed(5)} g/cm³ | SG(60°F): ${r.specificGravity60.toFixed(5)}`);
