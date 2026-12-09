import { drawCrossStarburst, drawSpeedLines } from './limitless-sakuga';
import { decay, disc, easeOut, seed01, shard, TAU, unit, type Canvas } from './technique-brush';
import type { BattleState, Effect } from './types';

function drawCinematicFrame(
  c: Canvas,
  w: number,
  h: number,
  alpha: number,
  pulse: number,
  reduced: boolean,
  darkHex: string,
  rimHex: string,
  innerHex: string,
): void {
  const power = unit(alpha);
  if (power <= 0.01) return;
  c.save();
  const outer = Math.hypot(w, h) * 0.62;
  const vig = c.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.25, w * 0.5, h * 0.48, outer);
  vig.addColorStop(0, `${darkHex}00`);
  vig.addColorStop(0.62, `${darkHex}66`);
  vig.addColorStop(1, `${darkHex}eb`);
  c.globalAlpha = power * (reduced ? 0.68 : 0.94);
  c.fillStyle = vig;
  c.fillRect(0, 0, w, h);

  const inset = 9;
  if (!reduced) c.globalCompositeOperation = 'lighter';
  c.globalAlpha = power * (reduced ? 0.5 : 0.82 + 0.12 * Math.sin(pulse * 8));
  c.strokeStyle = rimHex;
  c.lineWidth = 4;
  c.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  c.strokeStyle = innerHex;
  c.lineWidth = 1.4;
  c.strokeRect(inset + 1, inset + 1, w - (inset + 1) * 2, h - (inset + 1) * 2);
  c.restore();
}

function drawCalligraphyBanner(c: Canvas, w: number, h: number, title: string, t: number, stroke: string, fill: string, accent: string): void {
  const fade = easeOut(unit((t - 0.14) / 0.18)) * decay(t, 0.78, 0.22);
  if (fade <= 0.02) return;
  const cx = w * 0.5;
  const cy = h * 0.24;
  c.save();
  c.globalAlpha = fade * 0.96;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 28px "Songti SC", "Noto Serif CJK SC", serif';
  c.strokeStyle = stroke;
  c.lineWidth = 5.5;
  c.strokeText(title, cx, cy);
  c.fillStyle = fill;
  c.fillText(title, cx, cy);
  c.strokeStyle = accent;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(cx - 84 - t * 42, cy + 21);
  c.lineTo(cx + 84 + t * 42, cy + 21);
  c.stroke();
  c.restore();
}

function drawImpactFrame(
  c: Canvas,
  w: number,
  h: number,
  t: number,
  seed: number,
  bgColor: string,
  inkColor: string,
  accentColor: string,
  reduced: boolean,
): void {
  const fade = t > 0.72 ? decay(t, 0.72, 0.28) : 1;
  if (fade <= 0.02) return;
  const cx = w * 0.5;
  const cy = h * 0.48;

  c.save();
  c.globalAlpha = fade * (reduced ? 0.48 : 0.96);
  c.fillStyle = bgColor;
  c.fillRect(0, 0, w, h);

  // Concentration manga speedlines!
  drawSpeedLines(c, cx, cy, 82, Math.hypot(w, h) * 0.75, reduced ? 22 : 58, inkColor, seed, fade * 0.92, 1.35);

  // Iconic bold diagonal impact cross-slashes!
  for (const [ang, color, thick] of [
    [-0.36, inkColor, reduced ? 12 : 24],
    [0.34, accentColor, reduced ? 8 : 16],
    [-0.08, inkColor, reduced ? 7 : 14],
  ] as const) {
    c.save();
    c.translate(cx, cy);
    c.rotate(ang);
    c.fillStyle = color;
    const span = w * 0.62;
    c.beginPath();
    c.moveTo(-span, 0);
    c.quadraticCurveTo(0, -thick, span, 0);
    c.quadraticCurveTo(0, thick, -span, 0);
    c.closePath();
    c.fill();
    c.restore();
  }

  // Scattered high-contrast ink/energy shards!
  if (!reduced) {
    for (let i = 0; i < 20; i++) {
      const s = seed + i * 31.3;
      const a = seed01(s) * TAU;
      const dist = 56 + seed01(s + 2) * 320;
      shard(c, cx + Math.cos(a) * dist, cy + Math.sin(a) * dist * 0.7, Math.cos(a) * 34, Math.sin(a) * 26, 0.3, i % 3 === 0 ? accentColor : inkColor);
    }
  }
  disc(c, cx, cy, 24 * (1 - t * 0.35), 24 * (1 - t * 0.35), accentColor);
  c.restore();
}

function drawQuickBurstFlash(c: Canvas, ox: number, oy: number, w: number, h: number, p: number, coreHex: string, tintHex: string, reduced: boolean): void {
  if (p > 0.38) return;
  const fade = decay(p, 0.04, 0.34) ** 1.5;
  c.save();
  c.globalAlpha = fade * (reduced ? 0.22 : 0.62);
  const wash = c.createRadialGradient(ox, oy, 12, ox, oy, w * 0.85);
  wash.addColorStop(0, coreHex);
  wash.addColorStop(0.45, `${tintHex}aa`);
  wash.addColorStop(1, `${tintHex}00`);
  c.fillStyle = wash;
  c.fillRect(0, 0, w, h);
  if (!reduced) {
    c.globalCompositeOperation = 'lighter';
    drawSpeedLines(c, ox, oy, 110, w * 1.05, 22, tintHex, Math.round(ox), fade * 0.48, 0.9);
  }
  c.restore();
}

function drawMegumiOverlay(c: Canvas, state: BattleState, w: number, h: number, reduced: boolean): void {
  const pose = state.player.pose;
  if (pose?.skill !== undefined && (pose.skill.id === 'megumi-domain' || pose.skill.id === 'megumi-combination') && pose.frame <= pose.startup) {
    const t = unit(pose.frame / Math.max(1, pose.startup));
    const combo = pose.skill.id === 'megumi-combination';
    drawCinematicFrame(c, w, h, easeOut(t * 4), t, reduced, '#070316', '#8a52ff', combo ? '#fff0a4' : '#dfd2ff');
    drawCalligraphyBanner(c, w, h, combo ? '领域协同 · 十影齐发' : '领域展开 · 嵌合暗翳庭', t, '#070316e8', '#f2eaff', combo ? '#ffe580' : '#9c6eff');
    if (t > 0.8) {
      const surge = unit((t - 0.8) / 0.2);
      c.save();
      c.globalAlpha = surge * (reduced ? 0.24 : 0.72);
      c.fillStyle = combo ? '#f5eeff' : '#cbb2ff';
      c.fillRect(0, 0, w, h);
      c.restore();
    }
    return;
  }

  const comboFx: Effect | undefined = state.effects.find((fx) => fx.skillId === 'megumi-combination' && fx.kind === 'burst');
  if (comboFx !== undefined) {
    const p = unit(comboFx.progress);
    if (p < 0.74) drawCinematicFrame(c, w, h, 0.56, p * 4, reduced, '#070316', '#8a52ff', '#ffe888');
    // High-contrast obsidian + violet-gold impact frame on Ten Shadows finisher beat!
    if (p >= 0.74 && p <= 0.86) {
      drawImpactFrame(c, w, h, unit((p - 0.74) / 0.12), comboFx.id * 19, '#060312', '#ffffff', '#b87cff', reduced);
    }
  }
}

function drawGetoOverlay(c: Canvas, state: BattleState, camera: number, w: number, h: number, reduced: boolean): void {
  const pose = state.player.pose;
  if (pose?.skill?.id === 'geto-uzumaki' && pose.frame <= pose.startup) {
    const t = unit(pose.frame / Math.max(1, pose.startup));
    drawCinematicFrame(c, w, h, easeOut(t * 4), t, reduced, '#0c0416', '#f2b85c', '#e0a2ff');
    drawCalligraphyBanner(c, w, h, '极之番 · 漩涡', t, '#0c0416ee', '#fff0cf', '#f6c470');
    if (t > 0.82) {
      const surge = unit((t - 0.82) / 0.18);
      c.save();
      c.globalAlpha = surge * (reduced ? 0.24 : 0.8);
      c.fillStyle = '#fff5dc';
      c.fillRect(0, 0, w, h);
      c.restore();
    }
    return;
  }

  const uzu: Effect | undefined = state.effects.find((fx) => fx.skillId === 'geto-uzumaki' && fx.kind === 'beam');
  if (uzu !== undefined) {
    const p = unit(uzu.progress);
    const ox = (uzu.facing === 1 ? uzu.x : uzu.x + uzu.w) - camera;
    const oy = uzu.y + uzu.h * 0.48;
    // Brief obsidian-gold anime impact frame right on beam ignition!
    if (p < 0.14) {
      drawImpactFrame(c, w, h, unit(p / 0.14), uzu.id * 23, '#0b0416', '#ffd884', '#c868ff', reduced);
    } else {
      drawQuickBurstFlash(c, ox, oy, w, h, p - 0.1, '#ffffff', '#f2b862', reduced);
    }
    return;
  }

  const charge = state.effects.find((fx) => fx.skillId === 'geto-charge' && fx.kind === 'burst');
  if (charge !== undefined) {
    const ox = (charge.facing === 1 ? charge.x : charge.x + charge.w) - camera;
    drawQuickBurstFlash(c, ox, charge.y + charge.h * 0.5, w, h, unit(charge.progress), '#ffffff', '#c868ff', reduced);
  }
}

function drawYutaOverlay(c: Canvas, state: BattleState, camera: number, w: number, h: number, reduced: boolean): void {
  const pose = state.player.pose;
  if (pose?.skill?.id === 'yuta-domain' && pose.frame <= pose.startup) {
    const t = unit(pose.frame / Math.max(1, pose.startup));
    drawCinematicFrame(c, w, h, easeOut(t * 4), t, reduced, '#0d0618', '#ff64b2', '#bceeff');
    drawCalligraphyBanner(c, w, h, '领域展开 · 真赝相爱', t, '#0d0618ee', '#fff0f8', '#ff82c4');
    if (t > 0.78) {
      const surge = unit((t - 0.78) / 0.22);
      c.save();
      c.globalAlpha = surge * (reduced ? 0.26 : 0.88);
      c.fillStyle = '#fff4fa';
      c.fillRect(0, 0, w, h);
      if (!reduced) {
        c.globalCompositeOperation = 'lighter';
        drawCrossStarburst(c, w * 0.5, h * 0.45, w * 0.75 * surge, h * 0.5 * surge, 18 * surge, '#ff56a8', '#ffffff', 0.1, surge, false);
      }
      c.restore();
    }
    return;
  }

  const domain: Effect | undefined = state.effects.find((fx) => fx.skillId === 'yuta-domain' && fx.kind === 'burst');
  if (domain !== undefined) {
    const p = unit(domain.progress);
    if (p < 0.12) {
      drawQuickBurstFlash(c, w * 0.5, h * 0.46, w, h, p * 2.4, '#ffffff', '#ff7cc2', reduced);
    } else if (p < 0.72) {
      drawCinematicFrame(c, w, h, 0.52, p * 5, reduced, '#0d0618', '#ff64b2', '#c8f2ff');
    } else if (p <= 0.86) {
      // Iconic Pure-White + Pitch-Black & Rose-Pink Cross-Slash Impact Frame!
      drawImpactFrame(c, w, h, unit((p - 0.72) / 0.14), domain.id * 29, reduced ? '#f2e8f0' : '#ffffff', '#080510', '#ff489c', reduced);
    }
    return;
  }

  const speech = state.effects.find((fx) => fx.skillId === 'yuta-speech' && fx.kind === 'speech');
  if (speech !== undefined) {
    drawQuickBurstFlash(c, speech.x + speech.w * 0.5 - camera, speech.y + speech.h * 0.45, w, h, unit(speech.progress), '#ffffff', '#ff70cc', reduced);
    return;
  }

  const dash = state.effects.find((fx) => fx.skillId === 'yuta-dash' && fx.kind === 'burst');
  if (dash !== undefined) {
    const ox = (dash.facing === 1 ? dash.x : dash.x + dash.w) - camera;
    drawQuickBurstFlash(c, ox, dash.y + dash.h * 0.5, w, h, unit(dash.progress), '#ffffff', '#ff7cb8', reduced);
  }
}

/**
 * Post-world screen-space sakuga overlays & anime impact frames for Megumi, Geto, and Yuta.
 */
export function drawHeroScreenOverlay(c: Canvas, state: BattleState, camera: number, w: number, h: number, reduced: boolean): void {
  switch (state.config.heroId) {
    case 'megumi':
      drawMegumiOverlay(c, state, w, h, reduced);
      break;
    case 'geto':
      drawGetoOverlay(c, state, camera, w, h, reduced);
      break;
    case 'yuta':
      drawYutaOverlay(c, state, camera, w, h, reduced);
      break;
    case 'gojo':
      break;
  }
}
