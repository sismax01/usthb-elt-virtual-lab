/**
 * Complex Number Arithmetic & Complex Modified Nodal Analysis (MNA) AC Phasor Solver.
 * Solves arbitrary AC circuits (single-phase RL/RC/LC/RLC series & parallel,
 * 3-phase 0°/-120°/+120° Star & Delta, and 220V/24V single-phase Transformer)
 * with exact complex node voltages, branch currents, and signed Wattmeter active powers.
 */

export const C0 = { re: 0, im: 0 };
export const C1 = { re: 1, im: 0 };

export const c = (re, im = 0) => ({ re, im });
export const cAdd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
export const cSub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im });
export const cNeg = (a) => ({ re: -a.re, im: -a.im });
export const cMul = (a, b) => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
export const cDiv = (a, b) => {
  const denom = b.re * b.re + b.im * b.im;
  if (denom < 1e-18) return { re: 0, im: 0 };
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
};
export const cConj = (a) => ({ re: a.re, im: -a.im });
export const cAbs = (a) => Math.hypot(a.re, a.im);
export const cPolar = (mag, deg) => {
  const rad = (deg * Math.PI) / 180;
  return { re: mag * Math.cos(rad), im: mag * Math.sin(rad) };
};

/**
 * Solves complex linear system A * x = b using Gaussian elimination with partial pivoting.
 */
export function solveComplexSystem(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row.map((v) => ({ re: v.re, im: v.im })), { re: b[i].re, im: b[i].im }]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxMag = cAbs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      const mag = cAbs(M[row][col]);
      if (mag > maxMag) {
        maxMag = mag;
        pivotRow = row;
      }
    }
    if (maxMag < 1e-15) {
      return null; // Singular
    }
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = cDiv(M[row][col], pivot);
      if (factor.re === 0 && factor.im === 0) continue;
      for (let k = col; k <= n; k++) {
        M[row][k] = cSub(M[row][k], cMul(factor, M[col][k]));
      }
    }
  }

  const x = Array.from({ length: n }, () => ({ re: 0, im: 0 }));
  for (let row = n - 1; row >= 0; row--) {
    let sum = M[row][n];
    for (let col = row + 1; col < n; col++) {
      sum = cSub(sum, cMul(M[row][col], x[col]));
    }
    x[row] = cDiv(sum, M[row][row]);
  }
  return x;
}

/**
 * Builder for Complex Modified Nodal Analysis.
 * Node 0 is reference ground (V_0 = 0).
 */
export class ComplexMNA {
  constructor(numNodes) {
    this.numNodes = numNodes; // 0..numNodes-1 (node 0 is GND)
    this.admittances = []; // { n1, n2, Y }
    this.voltageSources = []; // { id, nPlus, nMinus, V } -> branch current flows nPlus -> nMinus
    this.transformers = []; // { id, p1, p2, s1, s2, m }
  }

  addImpedance(n1, n2, Z) {
    if (n1 === n2) return;
    const Y = cDiv(C1, Z);
    this.admittances.push({ n1, n2, Y });
  }

  addAdmittance(n1, n2, Y) {
    if (n1 === n2) return;
    this.admittances.push({ n1, n2, Y });
  }

  /**
   * Adds an ideal voltage source V(nPlus) - V(nMinus) = V.
   * For a 0V current sensor (Ammeter / Wattmeter I-coil), pass V = C0;
   * solved branch current I_k flows from nPlus -> nMinus through the sensor.
   */
  addVoltageSource(id, nPlus, nMinus, V) {
    this.voltageSources.push({ id, nPlus, nMinus, V });
  }

  /**
   * Adds an ideal transformer coupling: V(s1) - V(s2) = m * (V(p1) - V(p2)).
   */
  addIdealTransformer(id, p1, p2, s1, s2, m) {
    this.transformers.push({ id, p1, p2, s1, s2, m });
  }

  solve() {
    const numUnknownNodes = Math.max(0, this.numNodes - 1);
    const numVS = this.voltageSources.length;
    const numTX = this.transformers.length;
    const size = numUnknownNodes + numVS + numTX;

    if (size === 0) {
      return { nodeVoltages: [C0], branchCurrents: new Map(), ok: true };
    }

    const A = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => ({ re: 0, im: 0 }))
    );
    const b = Array.from({ length: size }, () => ({ re: 0, im: 0 }));

    const idx = (node) => node - 1; // node 0 is ground (-1)
    const addA = (r, col, val) => {
      if (r < 0 || col < 0) return;
      A[r][col] = cAdd(A[r][col], val);
    };

    // Tiny GMIN to ground prevents singular matrices on floating/unwired islands
    const GMIN = c(1e-9, 0);
    for (let n = 1; n < this.numNodes; n++) {
      addA(idx(n), idx(n), GMIN);
    }

    // 1. Stamp admittances
    for (const { n1, n2, Y } of this.admittances) {
      const r1 = idx(n1);
      const r2 = idx(n2);
      const negY = cNeg(Y);
      if (r1 >= 0) addA(r1, r1, Y);
      if (r2 >= 0) addA(r2, r2, Y);
      if (r1 >= 0 && r2 >= 0) {
        addA(r1, r2, negY);
        addA(r2, r1, negY);
      }
    }

    // 2. Stamp voltage sources & 0V current sensors
    this.voltageSources.forEach((vs, k) => {
      const row = numUnknownNodes + k;
      const rp = idx(vs.nPlus);
      const rm = idx(vs.nMinus);
      // KCL: current I_k leaves nPlus into component (+1) and enters nMinus (-1)
      if (rp >= 0) {
        addA(rp, row, C1);
        addA(row, rp, C1);
      }
      if (rm >= 0) {
        addA(rm, row, c(-1, 0));
        addA(row, rm, c(-1, 0));
      }
      b[row] = vs.V;
    });

    // 3. Stamp ideal transformers
    this.transformers.forEach((tx, k) => {
      const row = numUnknownNodes + numVS + k;
      const rp1 = idx(tx.p1);
      const rp2 = idx(tx.p2);
      const rs1 = idx(tx.s1);
      const rs2 = idx(tx.s2);
      const cm = c(tx.m, 0);
      const negCm = c(-tx.m, 0);

      // KCL with auxiliary I_sec leaving S1 into load -> primary draws +m*I_sec from P1
      if (rp1 >= 0) addA(rp1, row, cm);
      if (rp2 >= 0) addA(rp2, row, negCm);
      if (rs1 >= 0) addA(rs1, row, c(-1, 0));
      if (rs2 >= 0) addA(rs2, row, C1);

      // Voltage relation: (V(S1) - V(S2)) - m * (V(P1) - V(P2)) = 0
      if (rs1 >= 0) addA(row, rs1, C1);
      if (rs2 >= 0) addA(row, rs2, c(-1, 0));
      if (rp1 >= 0) addA(row, rp1, negCm);
      if (rp2 >= 0) addA(row, rp2, cm);
    });

    const x = solveComplexSystem(A, b);
    if (!x) {
      return { nodeVoltages: Array(this.numNodes).fill(C0), branchCurrents: new Map(), ok: false };
    }

    const nodeVoltages = [C0];
    for (let n = 1; n < this.numNodes; n++) {
      nodeVoltages.push(x[idx(n)]);
    }

    const branchCurrents = new Map();
    this.voltageSources.forEach((vs, k) => {
      branchCurrents.set(vs.id, x[numUnknownNodes + k]);
    });

    return { nodeVoltages, branchCurrents, ok: true };
  }
}
