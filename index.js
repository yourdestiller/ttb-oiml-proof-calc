/**
 * ttb-oiml-proof-calc — Zero-dependency OIML R 22 (1975) ethanol-water density polynomial,
 * US TTB Table 1 (60°F) & EU/Canada/UK OIML (20°C) hydrometer temperature correction,
 * Volume Correction Factor (VCF), Proof Gallons / LPA, and contraction-corrected dilution math.
 *
 * Built and maintained by Your Distillery (https://www.yourdistillery.com)
 * Free web calculator: https://www.yourdistillery.com/proof-temperature-correction-calculator
 *
 * References:
 *  - OIML International Recommendation R 22 (1975): International Alcoholometric Tables
 *  - US 27 CFR Part 30 (TTB Gauging Manual, Table 1)
 */

const A = [
  998.20123,
  -192.9769495,
  389.1238958,
  -1668.103923,
  13522.15441,
  -88292.78388,
  306287.4042,
  -613838.1234,
  747017.2998,
  -547846.1354,
  223446.0334,
  -39032.85426,
];

const B = [
  -0.20618513,
  -0.0052682542,
  0.000036130013,
  -0.00000038957702,
  0.000000007169354,
  -0.000000000099739231,
];

const C = [
  null,
  [null, 0.1693443461530087, -10.46914743455169, 71.96353469546523, -704.7478054272792, 3924.090430035045, -12101.64659068747, 22486.46550400788, -26055.62982188164, 18523.73922069467, -7420.201433430137, 1285.617841998974],
  [null, -0.01193013005057010, 0.2517399633803461, -2.170575700536993, 13.53034988843029, -50.29988758547014, 109.6355666577570, -142.2753946421155, 108.0435942856230, -44.14153236817392, 7.442971530188783],
  [null, -0.0006802995733503803, 0.01876837790289664, -0.2002561813734156, 1.022992966719220, -2.895696483903638, 4.810060584300675, -4.672147440794683, 2.458043105903461, -0.5411227621436812],
  [null, 0.000004075376675622027, -0.000008763058573471110, 0.000006515031360099368, -0.000001515784836987210],
  [null, -0.00000002788074354782409, 0.00000001345612883493354],
];

const GLASS_ALPHA = 0.000025;

export const T_REF_US_C = (60 - 32) * 5 / 9;
export const T_REF_EU_C = 20;
export const LITRES_PER_WINE_GALLON = 3.785411784;

export const fToC = f => (Number(f) - 32) * 5 / 9;
export const cToF = c => Number(c) * 9 / 5 + 32;

export function oimlDensity(w, tC) {
  const wc = Math.max(0, Math.min(1, Number(w)));
  const dt = Number(tC) - 20;
  let rho = A[0];
  let wp = wc;
  for (let k = 1; k < A.length; k++) { rho += A[k] * wp; wp *= wc; }
  let dtp = dt;
  for (let i = 0; i < B.length; i++) { rho += B[i] * dtp; dtp *= dt; }
  let dtPow = 1;
  for (let i = 1; i < C.length; i++) {
    dtPow *= dt;
    const row = C[i];
    let wPow = wc;
    for (let j = 1; j < row.length; j++) {
      rho += row[j] * wPow * dtPow;
      wPow *= wc;
    }
  }
  return rho;
}

export function massToAbv(w, tRefC = T_REF_US_C) {
  if (w <= 0) return 0;
  if (w >= 1) return 100;
  const rhoMix = oimlDensity(w, tRefC);
  const rhoEth = oimlDensity(1, tRefC);
  return (w * rhoMix / rhoEth) * 100;
}

export function abvToMass(abv, tRefC = T_REF_US_C) {
  const target = Math.max(0, Math.min(100, Number(abv)));
  if (target <= 0) return 0;
  if (target >= 100) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) * 0.5;
    if (massToAbv(mid, tRefC) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

function massForDensity(targetRho, tC) {
  const rhoWater = oimlDensity(0, tC);
  const rhoEth = oimlDensity(1, tC);
  if (targetRho >= rhoWater) return 0;
  if (targetRho <= rhoEth) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) * 0.5;
    if (oimlDensity(mid, tC) > targetRho) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

export function correctProofTemperature({
  reading,
  temp,
  tempUnit = 'F',
  standard = 'US',
  scale = 'proof',
  glassCorrection = true,
  obscurationProof = 0,
}) {
  const tRefC = standard === 'EU' ? T_REF_EU_C : T_REF_US_C;
  const tC = tempUnit === 'C' ? Number(temp) : fToC(temp);
  const tF = tempUnit === 'F' ? Number(temp) : cToF(temp);
  const appAbv = scale === 'proof' ? Number(reading) / 2 : Number(reading);
  const appProof = appAbv * 2;
  const obsc = Number(obscurationProof) || 0;

  if (!Number.isFinite(appAbv) || !Number.isFinite(tC) || appAbv < 0 || appAbv > 100 || tC < -20 || tC > 45) {
    return { ok: false, error: 'out_of_range' };
  }

  const wApp = abvToMass(appAbv, tRefC);
  const rhoMark = oimlDensity(wApp, tRefC);
  const rhoSample = glassCorrection ? rhoMark * (1 - GLASS_ALPHA * (tC - tRefC)) : rhoMark;
  const wTrue = massForDensity(rhoSample, tC);

  const trueAbvRef = massToAbv(wTrue, tRefC) + obsc / 2;
  const trueAbvUS = massToAbv(wTrue, T_REF_US_C) + obsc / 2;
  const trueAbvEU = massToAbv(wTrue, T_REF_EU_C) + obsc / 2;
  const trueProof = trueAbvUS * 2;

  const rhoRef = oimlDensity(wTrue, tRefC);
  const rhoAtT = oimlDensity(wTrue, tC);
  const vcf = rhoAtT / rhoRef;

  return {
    ok: true,
    standard,
    tRefC,
    tRefF: cToF(tRefC),
    tC,
    tF,
    appProof,
    appAbv,
    trueProof,
    trueAbv: trueAbvRef,
    trueAbvUS,
    trueAbvEU,
    massPct: wTrue * 100,
    densityAtTemp: rhoAtT / 1000,
    densityAtRef: rhoRef / 1000,
    specificGravity60: oimlDensity(wTrue, T_REF_US_C) / oimlDensity(0, T_REF_US_C),
    vcf,
    deltaProof: trueProof - appProof,
    deltaAbv: trueAbvRef - appAbv,
  };
}

export function calculateDilutionWater({ volume, currentAbv, targetAbv, standard = 'US' }) {
  const v1 = Number(volume), a1 = Number(currentAbv), a2 = Number(targetAbv);
  if (!(v1 > 0) || !(a1 > 0) || !(a2 > 0) || a2 >= a1 || a1 > 100) {
    return { ok: false, error: 'invalid_inputs' };
  }
  const tRefC = standard === 'EU' ? T_REF_EU_C : T_REF_US_C;
  const w1 = abvToMass(a1, tRefC);
  const w2 = abvToMass(a2, tRefC);
  const rho1 = oimlDensity(w1, tRefC);
  const rho2 = oimlDensity(w2, tRefC);
  const rhoW = oimlDensity(0, tRefC);

  const massSpirit = v1 * rho1;
  const massWater = massSpirit * (w1 / w2 - 1);
  const waterToAdd = massWater / rhoW;
  const finalVolume = (massSpirit + massWater) / rho2;
  const naiveWater = v1 * (a1 / a2 - 1);
  const contractionVolume = (v1 + waterToAdd) - finalVolume;

  return {
    ok: true,
    waterToAdd,
    finalVolume,
    naiveWater,
    contractionVolume,
    contractionPct: (contractionVolume / (v1 + waterToAdd)) * 100,
  };
}

export function alcoholTotals({ volume, unit = 'L', abv }) {
  const litres = unit === 'WG' ? Number(volume) * LITRES_PER_WINE_GALLON : Number(volume);
  const wg = litres / LITRES_PER_WINE_GALLON;
  const lpa = litres * (Number(abv) / 100);
  const pg = wg * ((Number(abv) * 2) / 100);
  return { litres, wineGallons: wg, lpa, proofGallons: pg };
}
