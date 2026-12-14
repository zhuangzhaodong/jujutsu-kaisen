import { drawCrossStarburst, drawSpeedLines } from './limitless-sakuga';
import { drawMegumiWoodblockImpact, drawSumiBorderFrame } from './megumi-overlay';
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
    drawSumiBorderFrame(c, w, h, easeOut(t * 4), combo ? '十种影法术 · 群影狩猎' : '领域展开 · 嵌合暗翳庭', t, reduced);
    if (t > 0.84) {
      const surge = unit((t - 0.84) / 0.16);
      c.save();
      c.globalAlpha = surge * (reduced ? 0.22 : 0.65);
      c.fillStyle = '#040608';
      c.fillRect(0, 0, w, h);
      c.restore();
    }
    return;
  }

  const comboFx: Effect | undefined = state.effects.find((fx) => fx.skillId === 'megumi-combination' && fx.kind === 'burst');
  if (comboFx !== undefined) {
    const p = unit(comboFx.progress);
    if (p < 0.74) drawSumiBorderFrame(c, w, h, 0.72, '', p, reduced);
    // Megumi-exclusive Japanese Washi-paper & Sumi-e Wolf-Claw Woodblock Impact Frame!
    if (p >= 0.74 && p <= 0.87) {
      drawMegumiWoodblockImpact(c, w, h, unit((p - 0.74) / 0.13), comboFx.id * 19, reduced);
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

  if (pose?.skill?.id === 'geto-parade' && pose.frame <= pose.startup) {
    const t = unit(pose.frame / Math.max(1, pose.startup));
    drawCinematicFrame(c, w, h, easeOut(t * 4) * 0.78, t, reduced, '#0d0418', '#b868ff', '#ffd088');
    drawCalligraphyBanner(c, w, h, '百鬼夜行', t, '#0c0416ee', '#f6e4ff', '#d48cff');
    return;
  }

  const uzu: Effect | undefined = state.effects.find((fx) => fx.skillId === 'geto-uzumaki' && fx.kind === 'beam');
  if (uzu !== undefined) {
    const p = unit(uzu.progress);
    const ox = (uzu.facing === 1 ? uzu.x : uzu.x + uzu.w) - camera;
    const oy = uzu.y + uzu.h * 0.48;
    if (p < 0.14) {
      drawImpactFrame(c, w, h, unit(p / 0.14), uzu.id * 23, '#0b0416', '#ffd884', '#c868ff', reduced);
    } else {
      drawQuickBurstFlash(c, ox, oy, w, h, p - 0.1, '#ffffff', '#f2b862', reduced);
    }
    return;
  }

  const dragon = state.effects.find((fx) => fx.skillId === 'geto-dragon' && fx.kind === 'beam');
  if (dragon !== undefined) {
    const p = unit(dragon.progress);
    const ox = (dragon.castOrigin?.x ?? (dragon.facing === 1 ? dragon.x : dragon.x + dragon.w)) - camera;
    // Flash cleanly right as Rainbow Dragon finishes its mid-air pause and launches forward!
    if (p >= 0.42 && p < 0.72) {
      drawQuickBurstFlash(c, ox + dragon.facing * 72, dragon.y + dragon.h * 0.36, w, h, unit((p - 0.42) / 0.3), '#ffffff', '#88ecff', reduced);
    }
    return;
  }

  const cloud = state.effects.find((fx) => fx.skillId === 'geto-playful-cloud' && fx.kind === 'burst');
  if (cloud !== undefined) {
    const ox = (cloud.facing === 1 ? cloud.x : cloud.x + cloud.w) - camera;
    drawQuickBurstFlash(c, ox, cloud.y + cloud.h * 0.5, w, h, unit(cloud.progress), '#fff2d8', '#ff4858', reduced);
  }
}

function drawYutaOverlay(c: Canvas, state: BattleState, camera: number, w: number, h: number, reduced: boolean): void {
  const pose = state.player.pose;
  if (pose?.skill?.id === 'yuta-domain' && pose.frame <= pose.startup) {
    const t = unit(pose.frame / Math.max(1, pose.startup));
    drawCinematicFrame(c, w, h, easeOut(t * 4), t, reduced, '#0a081a', '#8ce8ff', '#ff82cc');
    drawCalligraphyBanner(c, w, h, '真赝相爱 · 狂风剑岚', t, '#0b081aee', '#f4fbff', '#ff88ce');
    if (t > 0.78) {
      const surge = unit((t - 0.78) / 0.22);
      c.save();
      c.globalAlpha = surge * (reduced ? 0.24 : 0.82);
      c.fillStyle = '#f2fbff';
      c.fillRect(0, 0, w, h);
      if (!reduced) {
        c.globalCompositeOperation = 'lighter';
        drawCrossStarburst(c, w * 0.5, h * 0.45, w * 0.72 * surge, h * 0.48 * surge, 16 * surge, '#70e0ff', '#ffffff', 0.12, surge, false);
      }
      c.restore();
    }
    return;
  }

  const tempest: Effect | undefined = state.effects.find((fx) => fx.skillId === 'yuta-domain' && fx.kind === 'beam');
  if (tempest !== undefined) {
    const p = unit(tempest.progress);
    const contact = tempest.waveContact;
    if (contact !== undefined && contact.progress < 0.28) {
      // Pure white-ink-rose Sword-Tempest Manga Impact Frame right as the hurricane detonates!
      drawImpactFrame(c, w, h, unit(contact.progress / 0.28), tempest.id * 29, reduced ? '#edf3f8' : '#ffffff', '#080814', '#ff54b4', reduced);
    } else if (p < 0.84) {
      drawCinematicFrame(c, w, h, 0.46, p * 6, reduced, '#0a081a', '#8ce8ff', '#ff84ca');
      const ox = (tempest.waveHead?.x ?? tempest.castOrigin?.x ?? tempest.x) - camera;
      if (p < 0.22) drawQuickBurstFlash(c, ox, FLOOR_MID_Y(h), w, h, p * 1.4, '#ffffff', '#94ecff', reduced);
    }
    return;
  }

  const speech = state.effects.find((fx) => fx.skillId === 'yuta-speech' && fx.kind === 'speech');
  if (speech !== undefined) {
    const p = unit(speech.progress);
    const sx = speech.x + speech.w * 0.5 - camera;
    if (p < 0.28) {
      drawQuickBurstFlash(c, sx, speech.y + speech.h * 0.45, w, h, p * 1.3, '#ffffff', '#ff70cc', reduced);
    } else if (p >= 0.65 && p < 0.88) {
      drawQuickBurstFlash(c, sx + speech.facing * 42, speech.y + speech.h * 0.65, w, h, unit((p - 0.65) / 0.23), '#ffffff', '#88eeff', reduced);
    }
    return;
  }

  const iaido = state.effects.find((fx) => fx.skillId === 'yuta-ice' && fx.kind === 'burst');
  if (iaido !== undefined) {
    const p = unit(iaido.progress);
    const ox = (iaido.castOrigin?.x ?? (iaido.facing === 1 ? iaido.x : iaido.x + iaido.w)) - camera;
    if (p < 0.26) {
      drawQuickBurstFlash(c, ox + iaido.facing * 120, iaido.y + iaido.h * 0.5, w, h, p * 1.4, '#ffffff', '#72ecff', reduced);
    } else if (p >= 0.3 && p < 0.56) {
      drawQuickBurstFlash(c, ox + iaido.facing * 180, iaido.y + iaido.h * 0.5, w, h, unit((p - 0.3) / 0.26), '#ffffff', '#ff78cc', reduced);
    }
  }
}

function FLOOR_MID_Y(h: number): number {
  return h * 0.58;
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
