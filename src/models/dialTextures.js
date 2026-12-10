import * as THREE from 'three';

/**
 * High-resolution (1024px) procedural CanvasTexture generators for crisp,
 * razor-sharp USTHB lab meter dials & plaques with anisotropy=8.
 * Memoized by key so textures are generated once and never leak GPU memory.
 */
const textureCache = new Map();

function getCachedTexture(key, width, height, drawFn) {
  if (textureCache.has(key)) return textureCache.get(key);
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function getBenchNumberTexture(num = '10') {
  return getCachedTexture(`bench-num-hd-${num}`, 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 18;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 190px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), w / 2, h / 2 + 8);
  });
}

export function getVariacDialTexture() {
  return getCachedTexture('variac-dial-hd', 1024, 1024, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.48;

    ctx.fillStyle = '#d4d9dd';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 8;
    ctx.stroke();

    const startAngle = Math.PI * 0.65;
    const sweep = Math.PI * 1.7;

    for (let v = 0; v <= 250; v += 10) {
      const frac = v / 250;
      const ang = startAngle + frac * sweep;
      const isMajor = v % 50 === 0;
      const innerR = isMajor ? r * 0.61 : r * 0.7;
      const outerR = r * 0.78;

      ctx.strokeStyle = v === 50 ? '#dc2626' : '#111827';
      ctx.lineWidth = isMajor ? 10 : 5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * innerR, cy + Math.sin(ang) * innerR);
      ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
      ctx.stroke();

      if (isMajor) {
        const tx = cx + Math.cos(ang) * (r * 0.87);
        const ty = cy + Math.sin(ang) * (r * 0.87);
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(ang + Math.PI / 2);
        ctx.fillStyle = v === 50 ? '#b91c1c' : '#0f172a';
        ctx.font = 'bold 56px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(v), 0, 0);
        ctx.restore();
      }
    }
  });
}

export function getVariacPlaqueTexture() {
  return getCachedTexture('variac-plaque-hd', 1024, 320, (ctx, w, h) => {
    ctx.fillStyle = '#e8da35';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3f3f1d';
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 68px Inter, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Sortie  0 à 250 V  ~ 5A', 46, 98);
    ctx.fillText('Secteur  220 V   ALT5A', 46, 188);
    ctx.font = 'bold 46px Inter, Arial, sans-serif';
    ctx.fillText('LANGLOIS  33174 GRADIGNAN', 46, 272);
  });
}

export function getAmmeterDialTexture() {
  return getCachedTexture('ammeter-ms301-dial-real-v2', 1024, 640, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Top 3 terminal boxes matching real MCP MS301 photo: COM | 10A | A
    const boxes = [
      { label: 'COM', x: 155, border: '#0f172a', text: '#0f172a' },
      { label: '10A', x: 512, border: '#dc2626', text: '#dc2626' },
      { label: 'A', x: 869, border: '#0f172a', text: '#0f172a' },
    ];
    for (const b of boxes) {
      ctx.strokeStyle = b.border;
      ctx.lineWidth = 6;
      ctx.strokeRect(b.x - 96, 20, 192, 76);
      ctx.fillStyle = b.text;
      ctx.font = 'bold 48px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x, 59);
    }

    const cx = w / 2;
    const cy = h * 0.96;
    const rOuter = 432;
    const rMirror = 382;
    const rInner = 336;
    const startA = -Math.PI * 0.74;
    const endA = -Math.PI * 0.26;

    // Anti-parallax mirror band
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.arc(cx, cy, rMirror, startA, endA);
    ctx.stroke();

    // Outer 0-100 arc (black)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, startA, endA);
    ctx.stroke();

    for (let i = 0; i <= 50; i++) {
      const frac = i / 50;
      const ang = startA + frac * (endA - startA);
      const major = i % 10 === 0;
      const mid = i % 5 === 0 && !major;
      const tickLen = major ? 34 : mid ? 24 : 15;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = major ? 6 : mid ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
      ctx.lineTo(cx + Math.cos(ang) * (rOuter + tickLen), cy + Math.sin(ang) * (rOuter + tickLen));
      ctx.stroke();

      if (major) {
        const val = i * 2;
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 42px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          String(val),
          cx + Math.cos(ang) * (rOuter + 62),
          cy + Math.sin(ang) * (rOuter + 62)
        );
      }
    }

    // Inner 0-30 arc (red/AC + DC 3/30/300 calibres)
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, rInner, startA, endA);
    ctx.stroke();

    for (let i = 0; i <= 30; i++) {
      const frac = i / 30;
      const ang = startA + frac * (endA - startA);
      const major = i % 10 === 0;
      const mid = i % 5 === 0 && !major;
      const tickLen = major ? 26 : mid ? 18 : 11;
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = major ? 5 : mid ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
      ctx.lineTo(cx + Math.cos(ang) * (rInner - tickLen), cy + Math.sin(ang) * (rInner - tickLen));
      ctx.stroke();

      if (major || mid) {
        ctx.fillStyle = '#b91c1c';
        ctx.font = major ? 'bold 34px Inter, Arial, sans-serif' : 'bold 26px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          String(i),
          cx + Math.cos(ang) * (rInner - 48),
          cy + Math.sin(ang) * (rInner - 48)
        );
      }
    }

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 104px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A', cx, h * 0.78);

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 28px Inter, Arial, sans-serif';
    ctx.fillText('MCP MS301 • 600V CAT III • DC 1.5 / AC 2.0', cx, h * 0.93);
  });
}

export function getAmmeterSwitchPanelTexture() {
  return getCachedTexture('ammeter-ms301-panel-v1', 512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#1c1e21';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const r = 138;
    const acLabels = ['10mA', '30mA', '100mA', '300mA', '1A', '3A', '10A'];

    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 22px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('~ AC', w - 66, 36);

    ctx.fillStyle = '#94a3b8';
    ctx.fillText('⎓ DC', 66, 36);

    // Draw AC positions on right semicircle (bottom to top: +1.15 rad to -1.15 rad from +X)
    acLabels.forEach((lbl, idx) => {
      const t = idx / (acLabels.length - 1);
      const ang = 1.15 - t * 2.3; // canvas angle from +X (right side)
      const tx = cx + Math.cos(ang) * r;
      const ty = cy + Math.sin(ang) * r;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 102, cy + Math.sin(ang) * 102);
      ctx.lineTo(cx + Math.cos(ang) * 116, cy + Math.sin(ang) * 116);
      ctx.stroke();

      ctx.fillStyle = '#fecaca';
      ctx.font = 'bold 20px Inter, Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, tx - 8, ty);
    });

    // Mirror DC ticks on left side for visual fidelity
    const dcLabels = ['10mA', '30mA', '100mA', '300mA', '1A', '3A', '10A'];
    dcLabels.forEach((lbl, idx) => {
      const t = idx / (dcLabels.length - 1);
      const ang = Math.PI - (1.15 - t * 2.3);
      const tx = cx + Math.cos(ang) * r;
      const ty = cy + Math.sin(ang) * r;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 102, cy + Math.sin(ang) * 102);
      ctx.lineTo(cx + Math.cos(ang) * 116, cy + Math.sin(ang) * 116);
      ctx.stroke();

      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 18px Inter, Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(lbl, tx + 8, ty);
    });

    // Bottom MCP badge
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(24, h - 58, 128, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MCP', 88, h - 40);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 22px Inter, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('MS 301', w - 24, h - 40);
  });
}

export function getVoltmeterDialTexture() {
  return getCachedTexture('voltmeter-ganz-dial-real-v2', 1024, 680, (ctx, w, h) => {
    ctx.fillStyle = '#f8faf9';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h * 1.02;
    const rOuter = 490;
    const rMirror = 420;
    const rInner = 368;
    const r3V = 296;
    const startA = -Math.PI * 0.74;
    const endA = -Math.PI * 0.26;

    // Anti-parallax mirror arc
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.arc(cx, cy, rMirror, startA, endA);
    ctx.stroke();

    // Outer 0-150 scale (for 7.5V, 75V, 150V, 450V)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, startA, endA);
    ctx.stroke();

    for (let i = 0; i <= 75; i++) {
      const frac = i / 75;
      const ang = startA + frac * (endA - startA);
      const val = i * 2;
      const major = val % 20 === 0;
      const mid = val % 10 === 0 && !major;
      const len = major ? 36 : mid ? 24 : 12;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = major ? 6 : mid ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
      ctx.lineTo(cx + Math.cos(ang) * (rOuter + len), cy + Math.sin(ang) * (rOuter + len));
      ctx.stroke();

      if (major || val === 150) {
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 40px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          String(val),
          cx + Math.cos(ang) * (rOuter + 68),
          cy + Math.sin(ang) * (rOuter + 68)
        );
      }
    }

    // Middle 0-30 scale (for 30V & 3V DC)
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, rInner, startA, endA);
    ctx.stroke();

    for (let i = 0; i <= 30; i++) {
      const frac = i / 30;
      const ang = startA + frac * (endA - startA);
      const major = i % 5 === 0;
      const len = major ? 26 : 13;
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = major ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
      ctx.lineTo(cx + Math.cos(ang) * (rInner - len), cy + Math.sin(ang) * (rInner - len));
      ctx.stroke();

      if (major) {
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 34px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          String(i),
          cx + Math.cos(ang) * (rInner - 48),
          cy + Math.sin(ang) * (rInner - 48)
        );
      }
    }

    // Innermost 0-3 AC arc
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r3V, startA, endA);
    ctx.stroke();
    for (let i = 0; i <= 6; i++) {
      const frac = i / 6;
      const ang = startA + frac * (endA - startA);
      const val = i * 0.5;
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = i % 2 === 0 ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r3V, cy + Math.sin(ang) * r3V);
      ctx.lineTo(cx + Math.cos(ang) * (r3V - 16), cy + Math.sin(ang) * (r3V - 16));
      ctx.stroke();
      if (i % 2 === 0) {
        ctx.fillStyle = '#b91c1c';
        ctx.font = 'bold 26px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          String(val),
          cx + Math.cos(ang) * (r3V - 34),
          cy + Math.sin(ang) * (r3V - 34)
        );
      }
    }

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 110px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('V', cx, h * 0.78);

    ctx.font = 'bold 38px Inter, Arial, sans-serif';
    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'left';
    ctx.fillText('GANZ PDV', 36, 62);
    ctx.textAlign = 'right';
    ctx.font = 'bold 32px Inter, Arial, sans-serif';
    ctx.fillText('5000 Ω/V • Cl. 1.5/2.5', w - 36, 62);
  });
}

export function getVoltmeterSwitchPanelTexture() {
  return getCachedTexture('voltmeter-ganz-panel-v1', 256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e6e8ea';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 30px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('V ~ / ⎓', w / 2, 42);

    ctx.font = 'bold 20px Inter, Arial, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText('CAT III 600V', w / 2, 82);

    // Calibre list beside the rotary switch (center at y=390)
    const cals = ['450', '150', '75', '30', '7.5', '3'];
    ctx.font = 'bold 22px Inter, Arial, sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'right';
    cals.forEach((lbl, idx) => {
      const y = 265 + idx * 36;
      ctx.fillText(lbl, w - 18, y);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w - 72, y);
      ctx.lineTo(w - 58, y);
      ctx.stroke();
    });
  });
}

export function getWattmeterDialTexture() {
  return getCachedTexture('wattmeter-ms304-dial-real-v2', 1024, 640, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const boxes = [
      { label: 'COM', sub: 'I*', x: 152, color: '#0f172a' },
      { label: 'A', sub: 'I', x: 392, color: '#0f172a' },
      { label: 'COM', sub: 'V*', x: 632, color: '#dc2626' },
      { label: 'V', sub: 'V', x: 872, color: '#dc2626' },
    ];
    for (const b of boxes) {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 6;
      ctx.strokeRect(b.x - 84, 18, 168, 82);
      ctx.fillStyle = b.color;
      ctx.font = 'bold 40px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x, 46);
      ctx.font = 'bold 26px Inter, Arial, sans-serif';
      ctx.fillText(`(${b.sub})`, b.x, 82);
    }

    const cx = w / 2;
    const cy = h * 0.98;
    const r = 420;
    const startA = -Math.PI * 0.74;
    const endA = -Math.PI * 0.26;

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, endA);
    ctx.stroke();

    for (let i = 0; i <= 60; i++) {
      const frac = i / 60;
      const ang = startA + frac * (endA - startA);
      const major = i % 15 === 0;
      const mid = i % 5 === 0 && !major;
      const len = major ? 38 : mid ? 24 : 14;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = major ? 7 : mid ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
      ctx.lineTo(cx + Math.cos(ang) * (r + len), cy + Math.sin(ang) * (r + len));
      ctx.stroke();

      if (major) {
        const val = i * 2;
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 46px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          String(val),
          cx + Math.cos(ang) * (r + 70),
          cy + Math.sin(ang) * (r + 70)
        );
      }
    }

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 116px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('W', cx, h * 0.74);

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 26px Inter, Arial, sans-serif';
    ctx.fillText('MCP MS304 • 30W:×0.25 · 60W:×0.5 · 120W:×1 · 240W:×2 · 480W:×4', cx, h * 0.92);
  });
}

export function getWattmeterSwitchPanelTexture() {
  return getCachedTexture('wattmeter-ms304-panel-v1', 512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#1b1d20';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2 - 8;
    const r = 132;
    const volts = ['60V', '120V', '240V', '480V'];

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 24px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0.5A', 76, 36);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('1A', w - 76, 36);

    // Left arc: 0.5A x [60V, 120V, 240V, 480V] (bottom to top)
    volts.forEach((lbl, idx) => {
      const t = idx / (volts.length - 1);
      const ang = Math.PI - (0.9 - t * 1.8);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 98, cy + Math.sin(ang) * 98);
      ctx.lineTo(cx + Math.cos(ang) * 114, cy + Math.sin(ang) * 114);
      ctx.stroke();

      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 22px Inter, Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(lbl, cx + Math.cos(ang) * (r + 4), cy + Math.sin(ang) * (r + 4));
    });

    // Right arc: 1A x [60V, 120V, 240V, 480V] (bottom to top)
    volts.forEach((lbl, idx) => {
      const t = idx / (volts.length - 1);
      const ang = 0.9 - t * 1.8;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 98, cy + Math.sin(ang) * 98);
      ctx.lineTo(cx + Math.cos(ang) * 114, cy + Math.sin(ang) * 114);
      ctx.stroke();

      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 22px Inter, Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, cx + Math.cos(ang) * (r + 4), cy + Math.sin(ang) * (r + 4));
    });

    // Bottom MCP badge + MS304
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(24, h - 54, 124, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MCP', 86, h - 37);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 22px Inter, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('MS304', w - 24, h - 37);
  });
}

export function getRheostatFrontTexture() {
  return getCachedTexture('rheostat-front-hd', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#45484a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 58px Inter, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('100 Ω', w - 36, 144);
    ctx.fillText('1,8 A', w - 36, 216);
  });
}

export function getSismaxWallTexture() {
  return getCachedTexture('sismax-wall-gold-hd', 1024, 280, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);

    // Subtle brushed gold gradient
    const grad = ctx.createLinearGradient(0, 30, 0, h - 60);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.35, '#eab308');
    grad.addColorStop(0.7, '#ca8a04');
    grad.addColorStop(1, '#facc15');

    // Soft drop shadow for 3D embossed wall lettering look
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 6;

    ctx.fillStyle = grad;
    ctx.font = '900 162px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SISMAX', w / 2, h * 0.44);
    ctx.restore();

    // Crisp metallic gold stroke highlight
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 3;
    ctx.font = '900 162px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('SISMAX', w / 2, h * 0.44);

    // Clean subtitle bar underneath
    ctx.fillStyle = '#b45309';
    ctx.font = 'bold 30px Inter, Arial, sans-serif';
    ctx.fillText('USTHB  •  L2 AUTOMATIQUE  •  VIRTUAL LAB', w / 2, h * 0.84);
  });
}
