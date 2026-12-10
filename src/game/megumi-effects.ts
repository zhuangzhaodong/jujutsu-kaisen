import { drawWolfBiteSnap } from './megumi-bite';
import {
  drawBirdPuppetSilhouette,
  drawInkBillowCloud,
  drawInkGeyserPlume,
  drawInkSplatter,
  drawPainterlySlash,
  drawVolumetricStormBolt,
  drawWolfPuppetSilhouette,
} from './megumi-ink';
import { skillTexture } from './skill-textures';
import { decay, disc, easeOut, line, ring, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { Effect, Player, SummonKind } from './types';
import { ultimatePlate } from './ultimate-cinematics';

const FLOOR = 448;

export function drawMegumiWindup(c: Canvas, player: Player, x: number, y: number, amount: number, reduced: boolean): void {
  const id = player.pose?.skill?.id ?? '';
  const build = easeOut(unit(amount * 1.15));
  const floor = player.y - 2;
  c.save();

  // Soft billowing pitch-black liquid shadow puddle pooling beneath Megumi (no hard glowing ring!)
  const poolR = (id === 'megumi-combination' ? 96 : id === 'megumi-domain' ? 82 : 52) * (0.38 + build * 0.7);
  drawInkBillowCloud(c, player.x, floor + 2, poolR * 1.35, 16 + build * 10, 0.9, '#030407f5', '#0d152088');
  disc(c, player.x, floor + 2, poolR * 0.95, 7 + build * 4, '#030406ee');

  // Rising anti-gravity glossy black ink droplets lifting out of Megumi's shadow
  if (!reduced) {
    const drops = id === 'megumi-domain' || id === 'megumi-combination' ? 12 : 7;
    for (let i = 0; i < drops; i++) {
      const z = seed01(i * 31.7 + 5);
      const lift = ((amount * 1.9 + z) % 1) * (62 + z * 54);
      const dx = (z - 0.5) * poolR * 1.75;
      const r = (1 - lift / 120) * (3 + z * 3.5);
      if (r > 0.6) {
        disc(c, player.x + dx, floor - lift, r, r * 1.45, '#050609');
        disc(c, player.x + dx - 0.6, floor - lift - 0.8, r * 0.35, r * 0.45, '#ecefe9');
      }
    }
  }

  if (id === 'megumi-nue') {
    drawBirdPuppetSilhouette(c, player.x, floor, player.facing, amount, reduced);
    if (!reduced && amount > 0.32) {
      drawVolumetricStormBolt(c, x + player.facing * 22, y - 78, -player.facing * 16, 70, Math.floor(amount * 12) + 7, 2.2, true);
    }
  } else if (id === 'megumi-dogs') {
    drawWolfPuppetSilhouette(c, player.x, floor, player.facing, amount, reduced);
    if (!reduced) {
      drawInkSplatter(c, player.x, floor - 6, poolR * 0.88, Math.floor(amount * 10) + 3, 6, '#050609', '#d82236');
    }
  } else {
    // Chimera Shadow Garden / Ten Shadows Combination: billowing dark ink mist rising around Megumi!
    drawInkGeyserPlume(c, player.x - player.facing * 24, floor + 6, 44 * build, 118 * build, '#c8d6dc55', 7.3);
    drawInkBillowCloud(c, player.x, floor - 18, poolR * 1.15, 36 * build, 0.72, '#05070bd8', '#18243055');
    if (id === 'megumi-combination' && !reduced) {
      drawWolfPuppetSilhouette(c, player.x + player.facing * 10, floor - 6, player.facing, amount, false);
    }
  }
  c.restore();
}

export function drawMegumiBackdrop(c: Canvas, fx: Effect, camera: number, width: number, height: number, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = easeOut(unit(t * 5.2)) * decay(t, 0.74, 0.26);
  if (fade <= 0.01) return;
  const combo = fx.skillId === 'megumi-combination';

  c.save();
  // 1. Hand-painted MAPPA Sumi-e Chimera Shadow Garden atmospheric backdrop (ZERO wireframe ribs!)
  const plate = ultimatePlate('shadow');
  if (plate !== undefined && plate.naturalWidth > 0) {
    const zoom = reduced ? 1.02 : 1.03 + t * 0.04;
    const scale = Math.max((width + 48) / plate.naturalWidth, (height + 36) / plate.naturalHeight) * zoom;
    const pw = plate.naturalWidth * scale;
    const ph = plate.naturalHeight * scale;
    const panX = reduced ? 0 : Math.sin(t * Math.PI) * 18;
    c.globalAlpha = fade * (reduced ? 0.56 : combo ? 0.92 : 0.84);
    c.drawImage(plate, camera + (width - pw) * 0.5 - panX, (height - ph) * 0.48, pw, ph);
  } else {
    const atmos = c.createLinearGradient(0, 0, 0, height);
    atmos.addColorStop(0, '#05080dc8');
    atmos.addColorStop(0.68, '#0c141ed4');
    atmos.addColorStop(1, '#020305fa');
    c.globalAlpha = fade * 0.9;
    c.fillStyle = atmos;
    c.fillRect(camera - 24, 0, width + 48, height);
  }

  // 2. Seamless painted liquid-ink ocean waves surging along the arena floor (ZERO stroked lines!)
  const waveTex = skillTexture('megumi-domain');
  if (waveTex !== undefined && waveTex.naturalWidth > 0) {
    const waveW = width * 1.18;
    const waveH = combo ? 168 : 142;
    const drift1 = reduced ? 0 : Math.sin(t * TAU * 1.1) * 36;
    const drift2 = reduced ? 0 : Math.cos(t * TAU * 0.9) * 44;
    const rise = easeOut(unit(t * 4.2)) * 18;
    c.globalAlpha = fade * (reduced ? 0.65 : 0.94);
    c.drawImage(waveTex, camera - width * 0.09 + drift1, FLOOR - waveH + 74 - rise, waveW, waveH);
    if (!reduced) {
      c.globalAlpha = fade * 0.68;
      c.drawImage(waveTex, camera - width * 0.05 - drift2, FLOOR - waveH + 88 - rise * 0.6, waveW * 0.96, waveH * 0.88);
    }
  }

  // 3. Soft rolling ink-smoke haze & rising anti-gravity droplets across the flooded shadow sea
  if (!reduced) {
    const cx = fx.x + fx.w * 0.5;
    const spread = fx.w * 0.58;
    for (let i = 0; i < 6; i++) {
      const mx = cx + (i / 5 - 0.5) * spread * 2 + Math.sin(t * 5 + i * 1.7) * 28;
      drawInkBillowCloud(c, mx, FLOOR + 10, 95 + (i % 2) * 36, 30, fade * 0.72, '#030407eb', '#18243244');
    }
    for (let i = 0; i < 14; i++) {
      const z = seed01(fx.id + i * 23.1);
      const bx = cx + (z - 0.5) * spread * 2.1;
      const cycle = (t * 2.2 + z * 1.7) % 1;
      const lift = cycle * (combo ? 128 : 92);
      const rad = (1 - cycle) * (3 + z * 4);
      c.globalAlpha = fade * (1 - cycle * 0.7);
      disc(c, bx, FLOOR - lift, rad, rad * 1.35, '#040508');
      disc(c, bx - 0.7, FLOOR - lift - 0.8, rad * 0.35, rad * 0.4, '#e6ecea');
    }
  }
  c.restore();
}

export function drawMegumiRelease(c: Canvas, fx: Effect, reduced: boolean): void {
  const t = unit(fx.progress);
  const fade = decay(t, 0.72, 0.28);
  if (fade <= 0.01) return;
  const combo = fx.skillId === 'megumi-combination';
  const cx = fx.x + fx.w * 0.5;
  const reach = fx.w * (0.4 + 0.16 * easeOut(t * 7));
  const cel = reduced ? 0 : Math.floor(t * 18);

  c.save();
  c.globalAlpha *= fade;

  // 1. Painterly volumetric black-ink eruption plumes surging across the shadow ocean (ZERO wireframe triangles!)
  const plumes = reduced ? 3 : combo ? 8 : 6;
  for (let i = 0; i < plumes; i++) {
    const z = seed01(fx.id + i * 29.3);
    const phase = (t * (combo ? 2.8 : 2.1) + z * 1.4) % 1;
    const surge = Math.sin(phase * Math.PI) ** 1.35;
    if (surge < 0.1) continue;
    const px = cx + (i / Math.max(1, plumes - 1) - 0.5) * reach * 1.9;
    const h = (54 + z * (combo ? 116 : 84)) * surge;
    const w = 24 + z * 22;
    const spray = combo && i % 3 === 0 ? '#dc223855' : '#dce6ea44';
    drawInkGeyserPlume(c, px, FLOOR + 8, w, h, spray, fx.id + i * 5.7);
  }

  // 2. Ten Shadows Combination: Volumetric storm thunderbolts + wide painterly crimson-ink claw slashes!
  if (combo) {
    const bolts = reduced ? 2 : 3;
    for (let i = 0; i < bolts; i++) {
      const pPhase = (t * 2.5 + i * 0.31) % 1;
      const strike = decay(pPhase, 0.04, 0.42);
      if (strike <= 0.06) continue;
      const bx = cx + ((i + 0.5) / bolts - 0.5) * reach * 1.72;
      c.save();
      c.globalAlpha = fade * strike;
      drawVolumetricStormBolt(c, bx + (i % 2 === 0 ? -24 : 24), 14, i % 2 === 0 ? 24 : -24, FLOOR - 14, fx.id + cel + i * 17, 5.2 * strike, reduced);
      drawInkSplatter(c, bx, FLOOR - 4, 52 * (1 - strike * 0.3), fx.id + i * 11, reduced ? 4 : 9, '#050609', '#ffbd3a');
      c.restore();
    }
    const slashPhase = (t * 3.1) % 1;
    if (slashPhase < 0.56) {
      const sf = decay(slashPhase / 0.56, 0.2, 0.8);
      c.save();
      c.translate(cx + Math.sin(t * 8.5) * reach * 0.42, FLOOR - 64);
      c.scale(Math.floor(t * 3.1) % 2 === 0 ? 1 : -1, 1);
      drawPainterlySlash(c, 168, 20 * sf, 32, -0.44, '#050609', '#dc1e36', '#f2f5f4', sf);
      drawPainterlySlash(c, 142, 15 * sf, -24, 0.26, '#050609', '#dc1e36', '#f2f5f4', sf * 0.85);
      c.restore();
    }
  }
  c.restore();
}

export function drawMegumiSummonStrike(c: Canvas, fx: Effect, kind: SummonKind, x: number, y: number, t: number, reduced: boolean): void {
  const reach = Math.min(132, fx.w * 0.56);
  const fade = decay(t, 0.24, 0.76);
  const style = fx.attackStyle ?? 0;
  c.save();
  c.translate(x, y + 14);
  c.scale(fx.facing, 1);
  c.globalAlpha *= fade;

  switch (kind) {
    case 'nue': {
      const cel = fx.id + Math.floor(t * 14);
      if (style === 0) {
        // Style 0: Sky-Dive Talon Slam — plunging amber storm slash + russet feathers + billowing crater smoke
        drawPainterlySlash(c, reach * 1.45, 22 * fade, 34, 0.68, '#160d08', '#f09420', '#fff7dc', fade);
        drawVolumetricStormBolt(c, -reach * 0.35, -138, reach * 0.72, 156, cel, 4.4 * fade, reduced);
        drawInkBillowCloud(c, reach * 0.36, 18, 56 + t * 28, 22, fade * 0.82, '#070609dd', '#f5a83244');
      } else if (style === 1) {
        // Style 1: Wing-Clap Chain Thunder — overhead amber cloud burst + twin wide volumetric thunderbolts
        drawInkBillowCloud(c, 0, -110, 96, 38, fade * 0.72, '#ffbc3a66', '#16100a55');
        drawVolumetricStormBolt(c, -26, -124, -reach * 0.22, 146, cel, 4.6 * fade, reduced);
        drawVolumetricStormBolt(c, 22, -124, reach * 0.55, 146, cel + 13, 4.6 * fade, reduced);
      } else {
        // Style 2: Low Spiral Feather Blitz — sweeping horizontal russet-orange & ink wind smear + feathers
        drawPainterlySlash(c, reach * 1.65, 24 * fade, 18, -0.06, '#09070a', '#d86622', '#ffe8a8', fade);
        drawPainterlySlash(c, reach * 1.35, 14 * fade, -22, 0.14, '#09070a', '#ffae2a', '#fff8e0', fade * 0.82);
      }
      if (!reduced) {
        for (let f = 0; f < 7; f++) {
          const z = seed01(fx.id + f * 17);
          shard(c, (z - 0.2) * reach * 1.3 + t * 34, -56 + z * 82 + t * 26, 16, -6 + z * 10, 0.25, f % 2 === 0 ? '#c85422' : '#08090e');
        }
      }
      break;
    }
    case 'dogs': {
      // Black Dog (玉犬·浑): claw slams + genuine feral wolf-jaw 撕咬 strikes!
      c.translate(reach * 0.12, -14);
      if (style === 0) {
        drawPainterlySlash(c, reach * 1.5, 26 * fade, 36, 0.86, '#050609', '#df1e36', '#f4f6f5', fade);
        drawInkBillowCloud(c, reach * 0.28, 30, 62 + t * 26, 24, fade * 0.88, '#040508ee', '#df1e3638');
      } else if (style === 1) {
        // Style 1: Lunging Throat-Chomp Bite (突进锁喉撕咬)
        drawWolfBiteSnap(c, {
          x: reach * 0.32,
          y: -4,
          scale: 1.08,
          angle: -0.08,
          progress: t,
          jawDark: '#06070c',
          fangLight: '#f4f6f5',
          accent: '#e22038',
          reduced,
        });
      } else if (style === 2) {
        // Style 2: Double-Snap Feral Bite (二连獠牙撕咬)
        drawWolfBiteSnap(c, {
          x: reach * 0.24,
          y: -14,
          scale: 0.92,
          angle: -0.22,
          progress: t,
          jawDark: '#06070c',
          fangLight: '#f4f6f5',
          accent: '#e22038',
          reduced,
        });
        drawWolfBiteSnap(c, {
          x: reach * 0.44,
          y: 12,
          scale: 0.96,
          angle: 0.18,
          progress: Math.max(0, (t - 0.14) / 0.86),
          jawDark: '#06070c',
          fangLight: '#f4f6f5',
          accent: '#df1e36',
          reduced,
        });
      } else {
        drawInkGeyserPlume(c, reach * 0.18, 34, 34, 118 * easeOut(t * 3), '#df1e3644', fx.id + 3.1);
        drawPainterlySlash(c, reach * 1.48, 22 * fade, -40, -1.04, '#050609', '#e62238', '#f5f8f7', fade);
      }
      drawInkSplatter(c, reach * 0.3, 4, 44 + easeOut(t * 2.8) * 32, fx.id + style * 11, reduced ? 4 : 11, '#050609', '#e02238');
      break;
    }
    case 'dogs-white': {
      // White Dog (玉犬·白): swift silver-fang 撕咬 & flanking blitz strikes!
      c.translate(reach * 0.12, -14);
      if (style === 0) {
        // Style 0: Swift Silver-Fang Bite (雪影疾咬突袭)
        drawWolfBiteSnap(c, {
          x: reach * 0.3,
          y: -2,
          scale: 0.98,
          angle: -0.05,
          progress: t,
          jawDark: '#1e2836',
          fangLight: '#ffffff',
          accent: '#e0243a',
          reduced,
        });
      } else if (style === 1) {
        drawInkBillowCloud(c, -reach * 0.25, 0, reach * 0.85, 26, fade * 0.65, '#edf4faaa', '#98a8bc33');
        drawPainterlySlash(c, reach * 1.72, 18 * fade, 14, -0.05, '#1d2530', '#dbe8f4', '#ffffff', fade);
        drawPainterlySlash(c, reach * 1.25, 11 * fade, -14, 0.08, '#1d2530', '#df2438', '#ffffff', fade * 0.85);
      } else if (style === 2) {
        // Style 2: Leaping Aerial Bite (飞扑凌空撕咬)
        drawInkBillowCloud(c, reach * 0.15, 2, 74 + t * 44, 46 + t * 24, fade * 0.72, '#eef5fcaa', '#36445833');
        drawWolfBiteSnap(c, {
          x: reach * 0.34,
          y: -6,
          scale: 1.04,
          angle: 0.32,
          progress: t,
          jawDark: '#1e2836',
          fangLight: '#ffffff',
          accent: '#df2438',
          reduced,
        });
      } else {
        // Style 3: Skyward Silver-Fang Spiral Uppercut
        drawInkBillowCloud(c, reach * 0.2, 24, 52, 22, fade * 0.7, '#e8f4ffaa', '#28344644');
        drawPainterlySlash(c, reach * 1.5, 20 * fade, -38, -1.06, '#1c2430', '#e6f2fc', '#ffffff', fade);
        drawPainterlySlash(c, reach * 1.22, 13 * fade, -28, -0.78, '#1c2430', '#e0243a', '#ffffff', fade * 0.85);
      }
      drawInkSplatter(c, reach * 0.26, 2, 42 + easeOut(t * 2.8) * 32, fx.id + style * 13, reduced ? 4 : 10, '#e8f0f6', '#df2238');
      break;
    }
    case 'elephant': {
      const len = reach * (1.15 + easeOut(t * 3) * 0.55);
      drawInkBillowCloud(c, len * 0.5, 0, len * 0.62, 34 * fade, fade * 0.86, '#143a4ee0', '#c8f0fa66');
      drawPainterlySlash(c, len * 1.1, 24 * fade, 14, 0, '#0c2434', '#4ea8c4', '#eefcff', fade);
      break;
    }
    case 'serpent': {
      drawPainterlySlash(c, reach * 1.35, 18 * fade, 34, -0.28, '#05070b', '#3a7a72', '#d8f2ee', fade);
      drawPainterlySlash(c, reach * 1.35, 18 * fade, -34, 0.28, '#05070b', '#3a7a72', '#d8f2ee', fade);
      break;
    }
    case 'toad': {
      line(c, -8, -12, reach * 0.95, -4, '#080b0e', 9 * fade);
      line(c, -8, -12, reach * 0.95, -4, '#d9768a', 4.2 * fade);
      drawInkSplatter(c, reach * 0.95, -4, 30, fx.id + 2, reduced ? 4 : 7, '#06080b', '#e89aaa');
      break;
    }
    case 'rabbits': {
      for (let i = 0; i < (reduced ? 4 : 9); i++) {
        const z = seed01(fx.id + i * 19);
        const rx = (i / 8 - 0.45) * reach * 1.45;
        const ry = -8 - Math.abs(Math.sin(t * 7 + i)) * 28;
        shard(c, rx, ry, 18 * (z + 0.5), -10, 0.34, i % 2 === 0 ? '#eef3f2' : '#07090d');
      }
      break;
    }
    case 'mahoraga':
    case 'spirit':
    case 'rika': {
      ring(c, 0, -18, 28 + t * 18, 28 + t * 18, 0, TAU, '#d8b468', 3.4 * fade);
      drawInkSplatter(c, 0, -18, 48, fx.id + 15, reduced ? 4 : 8, '#06070a', '#ecd088');
      break;
    }
  }
  c.restore();
}
