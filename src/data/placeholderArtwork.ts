/**
 * Deterministic, offline-ready artistic postcard artwork generator
 * used while USE_PLACEHOLDERS is true in src/data/memories.ts.
 * Produces 30 distinct, filmic night/dusk/golden-hour SVG compositions
 * so zero external network requests are needed while designing & testing.
 */

interface Palette {
  skyTop: string;
  skyMid: string;
  horizon: string;
  glow: string;
  accent: string;
  silhouette: string;
  stars: string;
}

const PALETTES: Palette[] = [
  { skyTop: '#0d1428', skyMid: '#1f2848', horizon: '#c87e62', glow: '#f4c97a', accent: '#f7efe0', silhouette: '#080c19', stars: '#fff5de' },
  { skyTop: '#13162b', skyMid: '#30294a', horizon: '#d69788', glow: '#f9d7ad', accent: '#fbe8d4', silhouette: '#0c0e1c', stars: '#fdf0df' },
  { skyTop: '#091826', skyMid: '#17364e', horizon: '#7ea5b5', glow: '#e8d7b0', accent: '#f5f1e6', silhouette: '#061019', stars: '#e9f4ff' },
  { skyTop: '#181326', skyMid: '#382542', horizon: '#b86c68', glow: '#f2ba7e', accent: '#f9ead8', silhouette: '#0e0b16', stars: '#fff1dc' },
  { skyTop: '#0a141f', skyMid: '#162b38', horizon: '#5e888a', glow: '#e5c88c', accent: '#f3ede0', silhouette: '#070e15', stars: '#e8f5f0' },
  { skyTop: '#1a121b', skyMid: '#3e232c', horizon: '#c67d59', glow: '#f5ca82', accent: '#fcf0df', silhouette: '#100a10', stars: '#fff2d8' },
];

type SceneType = 'moonlake' | 'lanterns' | 'ridge' | 'lighthouse' | 'citylights' | 'window';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildStars(rng: () => number, color: string, count: number): string {
  const dots: string[] = [];
  for (let i = 0; i < count; i++) {
    const cx = Math.round(rng() * 600);
    const cy = Math.round(rng() * 440);
    const r = (0.7 + rng() * 1.9).toFixed(2);
    const op = (0.28 + rng() * 0.68).toFixed(2);
    dots.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="${op}"/>`);
  }
  return dots.join('');
}

function buildScene(type: SceneType, p: Palette, rng: () => number, id: number): string {
  const moonX = 160 + Math.round(rng() * 280);
  const moonY = 165 + Math.round(rng() * 130);
  const moonR = 26 + Math.round(rng() * 22);

  switch (type) {
    case 'moonlake': {
      const ripples = Array.from({ length: 14 }, (_, i) => {
        const y = 515 + i * 16;
        const w = moonR * (1.8 - i * 0.05) + rng() * 40;
        const op = (0.48 - i * 0.025).toFixed(2);
        return `<rect x="${(moonX - w / 2).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="3" rx="1.5" fill="${p.glow}" opacity="${op}"/>`;
      }).join('');
      return `
        <circle cx="${moonX}" cy="${moonY}" r="${moonR * 2.8}" fill="url(#mglow)" opacity="0.55"/>
        <circle cx="${moonX}" cy="${moonY}" r="${moonR}" fill="${p.accent}"/>
        <path d="M0 500 Q150 450 290 490 T600 475 L600 508 L0 508 Z" fill="${p.silhouette}" opacity="0.72"/>
        <rect x="0" y="505" width="600" height="295" fill="url(#water)"/>
        ${ripples}
        <path d="M0 680 Q110 615 210 690 T450 720 L600 660 L600 800 L0 800 Z" fill="${p.silhouette}"/>
      `;
    }
    case 'lanterns': {
      const lanterns = Array.from({ length: 11 }, (_, i) => {
        const x = 55 + rng() * 490;
        const y = 110 + i * 38 + rng() * 18;
        const s = 0.55 + (1 - i / 14) * 0.8;
        const w = 18 * s;
        const h = 24 * s;
        return `
          <ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(w * 2.1).toFixed(1)}" ry="${(h * 1.6).toFixed(1)}" fill="${p.glow}" opacity="0.22"/>
          <rect x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(w * 0.28).toFixed(1)}" fill="${p.glow}"/>
          <rect x="${(x - w * 0.28).toFixed(1)}" y="${(y + h * 0.1).toFixed(1)}" width="${(w * 0.56).toFixed(1)}" height="${(h * 0.35).toFixed(1)}" rx="2" fill="#fff7e2"/>
        `;
      }).join('');
      return `
        <circle cx="${moonX}" cy="${moonY - 40}" r="${moonR * 2.4}" fill="url(#mglow)" opacity="0.4"/>
        ${lanterns}
        <path d="M0 675 Q170 635 320 670 T600 645 L600 800 L0 800 Z" fill="${p.silhouette}"/>
      `;
    }
    case 'ridge': {
      const ridge1 = `M0 530 L90 465 L185 510 L295 430 L405 495 L515 440 L600 490 L600 800 L0 800 Z`;
      const ridge2 = `M0 600 L120 535 L250 585 L370 520 L485 570 L600 525 L600 800 L0 800 Z`;
      const ridge3 = `M0 680 Q180 615 360 665 T600 640 L600 800 L0 800 Z`;
      return `
        <circle cx="${moonX}" cy="${moonY}" r="${moonR * 3.1}" fill="url(#mglow)" opacity="0.6"/>
        <circle cx="${moonX}" cy="${moonY}" r="${moonR}" fill="${p.accent}"/>
        <circle cx="${moonX + moonR * 0.32}" cy="${moonY - moonR * 0.18}" r="${moonR * 0.85}" fill="${p.skyMid}" opacity="${id % 2 === 0 ? '0.9' : '0'}"/>
        <path d="${ridge1}" fill="${p.skyTop}" opacity="0.55"/>
        <path d="${ridge2}" fill="${p.skyTop}" opacity="0.82"/>
        <path d="${ridge3}" fill="${p.silhouette}"/>
      `;
    }
    case 'lighthouse': {
      const lx = 370 + Math.round((rng() - 0.5) * 140);
      return `
        <circle cx="${moonX}" cy="${moonY}" r="${moonR * 2.7}" fill="url(#mglow)" opacity="0.5"/>
        <circle cx="${moonX}" cy="${moonY}" r="${moonR * 0.9}" fill="${p.accent}"/>
        <polygon points="${lx},435 ${lx - 310},340 ${lx - 310},510" fill="${p.glow}" opacity="0.16"/>
        <polygon points="${lx},435 ${lx + 310},355 ${lx + 310},505" fill="${p.glow}" opacity="0.18"/>
        <rect x="0" y="560" width="600" height="240" fill="url(#water)"/>
        <path d="M0 570 Q${lx - 90} 540 ${lx - 28} 548 L${lx + 42} 548 Q510 560 600 585 L600 800 L0 800 Z" fill="${p.silhouette}"/>
        <polygon points="${lx - 14},550 ${lx + 14},550 ${lx + 9},445 ${lx - 9},445" fill="${p.silhouette}"/>
        <rect x="${lx - 12}" y="427" width="24" height="19" rx="2" fill="${p.silhouette}"/>
        <circle cx="${lx}" cy="436" r="6" fill="#fff6de"/>
      `;
    }
    case 'citylights': {
      const buildings: string[] = [];
      let bx = -10;
      while (bx < 620) {
        const bw = 28 + Math.round(rng() * 44);
        const bh = 90 + Math.round(rng() * 195);
        const by = 640 - bh;
        buildings.push(`<rect x="${bx}" y="${by}" width="${bw}" height="${bh + 160}" fill="${p.silhouette}"/>`);
        const cols = Math.floor((bw - 10) / 10);
        const rows = Math.floor((bh - 18) / 14);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (rng() > 0.62) {
              const wx = bx + 6 + c * 10;
              const wy = by + 10 + r * 14;
              const op = (0.35 + rng() * 0.6).toFixed(2);
              buildings.push(`<rect x="${wx}" y="${wy}" width="4" height="6" rx="0.6" fill="${p.glow}" opacity="${op}"/>`);
            }
          }
        }
        bx += bw + Math.round(rng() * 6);
      }
      return `
        <circle cx="${moonX}" cy="${moonY}" r="${moonR * 2.5}" fill="url(#mglow)" opacity="0.45"/>
        <circle cx="${moonX}" cy="${moonY}" r="${moonR * 0.88}" fill="${p.accent}"/>
        ${buildings.join('')}
        <rect x="0" y="640" width="600" height="160" fill="${p.silhouette}" opacity="0.88"/>
      `;
    }
    case 'window': {
      const dots = Array.from({ length: 18 }, () => {
        const cx = 75 + rng() * 450;
        const cy = 220 + rng() * 320;
        const r = 4 + rng() * 16;
        return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${p.glow}" opacity="${(0.14 + rng() * 0.24).toFixed(2)}"/>`;
      }).join('');
      return `
        <circle cx="${moonX}" cy="${moonY}" r="${moonR * 2.6}" fill="url(#mglow)" opacity="0.5"/>
        <circle cx="${moonX}" cy="${moonY}" r="${moonR * 0.92}" fill="${p.accent}"/>
        ${dots}
        <path d="M0 0 H600 V800 H0 Z M86 92 V678 H514 V92 Z" fill="${p.silhouette}" fill-rule="evenodd"/>
        <rect x="294" y="92" width="12" height="586" fill="${p.silhouette}"/>
        <rect x="86" y="405" width="428" height="12" fill="${p.silhouette}"/>
      `;
    }
  }
}

export function generatePlaceholderArtworkUrl(id: number): string {
  const rng = mulberry32(id * 2654435761 + 2027);
  const p = PALETTES[(id - 1) % PALETTES.length];
  const scenes: SceneType[] = ['moonlake', 'lanterns', 'ridge', 'lighthouse', 'citylights', 'window'];
  const sceneType = scenes[(id + Math.floor(id / 6)) % scenes.length];
  const stars = buildStars(rng, p.stars, 52);
  const scene = buildScene(sceneType, p, rng, id);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.skyTop}"/>
        <stop offset="56%" stop-color="${p.skyMid}"/>
        <stop offset="100%" stop-color="${p.horizon}"/>
      </linearGradient>
      <radialGradient id="mglow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${p.glow}" stop-opacity="0.9"/>
        <stop offset="45%" stop-color="${p.glow}" stop-opacity="0.26"/>
        <stop offset="100%" stop-color="${p.glow}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.horizon}" stop-opacity="0.65"/>
        <stop offset="35%" stop-color="${p.skyMid}" stop-opacity="0.92"/>
        <stop offset="100%" stop-color="${p.silhouette}"/>
      </linearGradient>
    </defs>
    <rect width="600" height="800" fill="url(#sky)"/>
    ${stars}
    ${scene}
    <text x="300" y="756" text-anchor="middle" font-family="Georgia, serif" font-size="16" letter-spacing="4" fill="${p.accent}" opacity="0.58">NO. ${String(id).padStart(2, '0')} · 2026</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
