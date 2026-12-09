import { drawBossSprite } from './boss-sprites';
import { CURSES } from './data';
import type { BattleState } from './types';

export function drawBossCutin(c: CanvasRenderingContext2D, state: BattleState, reducedMotion: boolean): void {
  const cue = state.bossCue;
  if (cue === undefined) return;
  const age = state.frame - cue.frame;
  const boss = state.enemies.find(({ id }) => id === cue.enemyId);
  if (boss === undefined || age > cue.warning + 9) return;
  const portrait = 1 - Math.min(1, Math.max(0, (age - 32) / 14));
  const opacity = Math.min(1, (age + 2) / 5, (cue.warning + 10 - age) / 9);
  const color = CURSES[boss.kind].color;
  const width = 286 + 92 * portrait;
  c.save();
  c.translate(36 - (1 - opacity) * (reducedMotion ? 0 : 15), 114);
  c.globalAlpha *= opacity;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(width, 0);
  c.lineTo(width - 28, 101);
  c.lineTo(0, 101);
  c.closePath();
  const fill = c.createLinearGradient(0, 0, width, 0);
  fill.addColorStop(0, '#171220f5');
  fill.addColorStop(1, '#101018ed');
  c.fillStyle = fill;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = color;
  c.fillRect(0, 0, 4, 101);
  if (portrait > 0) {
    c.save();
    c.globalAlpha *= portrait;
    c.beginPath();
    c.rect(5, 1, 101, 99);
    c.clip();
    const shine = c.createLinearGradient(4, 0, 110, 83);
    shine.addColorStop(0, color);
    shine.addColorStop(1, '#1b1724');
    c.fillStyle = shine;
    c.fillRect(5, 0, 103, 101);
    const feet = boss.kind === 'kenjaku' ? 223 : 179;
    drawBossSprite(c, boss.kind, 'warn', boss.timer, { x: 49, y: feet, facing: 1, phase: boss.phase, size: 1.43 }, true);
    c.restore();
  }
  const textX = 20 + portrait * 102;
  c.textAlign = 'left';
  c.font = '700 18px system-ui,sans-serif';
  c.fillStyle = color;
  c.fillText(CURSES[boss.kind].name, textX, 35, 223);
  c.font = '900 27px system-ui,sans-serif';
  c.fillStyle = '#fbf4ff';
  c.fillText(cue.title, textX, 70, 223);
  c.restore();
  c.restore();
}
