# ttb-oiml-proof-calc

Zero-dependency JavaScript (ESM) library and CLI for **craft distillery alcoholometry**:

- **US TTB Table 1 (60°F)** hydrometer proof temperature correction (27 CFR Part 30)
- **OIML R 22 (20°C)** ethanol-water density polynomial (EU / UK HMRC / Canada CRA standard)
- **Glass hydrometer thermal expansion** correction (`α = 25 × 10⁻⁶ /°C`)
- **Volume Correction Factor (VCF)**, density (`g/cm³`), specific gravity (`60°F`), and obscuration
- **Volumetric contraction-corrected dilution water** calculation (accounts for ethanol-water mixing shrinkage)
- **Proof Gallons (PG)**, **Wine Gallons (WG)**, and **Litres of Pure Alcohol (LPA)** conversions

> Built and maintained by **[Your Distillery](https://www.yourdistillery.com)** — flat-rate cloud ERP for craft distilleries (US TTB, Canada CRA B266/B262/B263/B270, UK HMRC MYAD/W1/W5, EU EMCS Phase 4.2 XML, visual rackhouse barrel maps, and batch COGS).
>
> **Try the free no-login web calculator:** https://www.yourdistillery.com/proof-temperature-correction-calculator

---

## Install

```bash
npm install ttb-oiml-proof-calc
```

Or run directly in Node.js 18+ or modern browsers (zero dependencies, pure ES module).

---

## JavaScript Usage

### 1. Hydrometer Proof Temperature Correction (US TTB Table 1 & OIML R 22)

```js
import { correctProofTemperature } from 'ttb-oiml-proof-calc';

// US TTB Table 1 (60°F): 125 apparent proof measured at 72°F
const us = correctProofTemperature({
  reading: 125,
  temp: 72,
  tempUnit: 'F',
  standard: 'US',
  scale: 'proof',
});

console.log(us.trueProof.toFixed(2)); // "120.39" Proof
console.log(us.trueAbv.toFixed(2));   // "60.20" % ABV
console.log(us.vcf.toFixed(5));       // "0.99415" (Volume Correction Factor)

// EU / UK / Canada OIML R 22 (20°C): 62.5% apparent ABV measured at 22°C
const eu = correctProofTemperature({
  reading: 62.5,
  temp: 22,
  tempUnit: 'C',
  standard: 'EU',
  scale: 'abv',
});

console.log(eu.trueAbv.toFixed(2));   // "61.81" % ABV at 20°C
```

### 2. Contraction-Corrected Dilution Water (Proofing Down)

Ethanol and water contract when mixed, so naive `C1 × V1 = C2 × V2` formulas consistently under-predict the exact water volume required to hit target bottling proof.

```js
import { calculateDilutionWater } from 'ttb-oiml-proof-calc';

// Proof down 200 Wine Gallons (or Litres) from 62.5% ABV (125 Proof) to 45% ABV (90 Proof)
const mix = calculateDilutionWater({
  volume: 200,
  currentAbv: 62.5,
  targetAbv: 45,
  standard: 'US',
});

console.log({
  waterToAdd: mix.waterToAdd.toFixed(2),       // exact contraction-corrected water
  finalVolume: mix.finalVolume.toFixed(2),     // resulting volume at 60°F
  contractionPct: mix.contractionPct.toFixed(2) // % volume shrinkage
});
```

### 3. Proof Gallons (PG) & Litres of Pure Alcohol (LPA)

```js
import { alcoholTotals } from 'ttb-oiml-proof-calc';

const totals = alcoholTotals({ volume: 53, unit: 'WG', abv: 62.5 });
// => { litres: 200.627, wineGallons: 53, lpa: 125.392, proofGallons: 66.25 }
```

---

## CLI Usage

```bash
# US TTB Table 1 (125 apparent proof at 72°F)
npx proof-calc 125 72 F US proof

# EU / UK / Canada OIML R 22 (62.5% apparent ABV at 22°C)
npx proof-calc 62.5 22 C EU abv

# Contraction-corrected dilution (200 L from 62.5% to 45% ABV)
npx proof-calc dilute 200 62.5 45 EU
```

---

## Run Tests

```bash
npm test
```

## Related Free Calculators & Tools
- [Watch the 30-Second Your Distillery Overview (YouTube)](https://youtu.be/dAJgA0VSXuA)
- [Proof Temperature Correction Calculator (TTB Table 1 / OIML R 22)](https://www.yourdistillery.com/proof-temperature-correction-calculator)
- [US Proof Gallon & CBMA Excise Tax Calculator](https://www.yourdistillery.com/proof-gallon-calculator)
- [Contraction-Corrected Proofing & Dilution Calculator](https://www.yourdistillery.com/proofing-dilution-calculator)
- [Barrel Angel's Share Calculator](https://www.yourdistillery.com/angels-share-calculator)
- [Your Distillery ERP — 14-Day Free Trial (No Credit Card Required)](https://www.yourdistillery.com)

[![Watch Your Distillery in 30 Seconds](https://img.youtube.com/vi/dAJgA0VSXuA/hqdefault.jpg)](https://youtu.be/dAJgA0VSXuA)

## License

MIT © [Your Distillery](https://www.yourdistillery.com)
