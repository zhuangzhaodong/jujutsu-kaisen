import { CURSES } from './data';
import { easeOut, unit } from './technique-brush';
import type { BattleState, BossId } from './types';

export const BOSS_TAUNT_LINES: Record<BossId, readonly string[]> = {
  sukuna: ['就凭这种程度，也想伤到本王？', '太慢了，小鬼。', '无聊的把戏，滚开。', '连本王的衣角都碰不到吗？'],
  mahito: ['哈哈，打偏咯～', '太天真啦，术师！', '这种攻击可碰不到我的灵魂哦！', '再来一次？真有趣呢！'],
  hanami: ['徒劳的挣扎。', '愚昧之力，伤不到大地。', '再怎么挥舞也是白费力气。'],
  kenjaku: ['百年来，我见惯了这种招数。', '仅此而已吗？真令人失望。', '你的破绽，我早已看穿。'],
  calamity: ['……蝼蚁之力。', '……不堪一击。', '……太弱了。'],
};

export function pickBossTaunt(kind: BossId, seed: number): string {
  const lines = BOSS_TAUNT_LINES[kind];
  return lines[Math.abs(seed) % lines.length] ?? lines[0] ?? '太慢了。';
}

/**
 * Draws a high-contrast manga taunt speech callout anchored cleanly above a Boss
 * whenever the Boss blocks (格挡) or blinks away from (瞬移) a player's attack.
 */
export function drawBossTaunt(c: CanvasRenderingContext2D, state: BattleState, camera: number, canvasWidth: number, reducedMotion: boolean): void {
  const taunt = state.bossTaunt;
  if (taunt === undefined) return;
  const age = state.frame - taunt.frame;
  if (age < 0 || age > taunt.duration) return;
  const boss = state.enemies.find((enemy) => enemy.id === taunt.enemyId && enemy.hp > 0);
  if (boss === undefined) return;

  const enterT = easeOut(unit((age + 1) / 8));
  const exitT = unit((taunt.duration - age) / 14);
  const alpha = Math.min(enterT, exitT);
  if (alpha <= 0.01) return;

  const accent = CURSES[taunt.kind].color;
  const bossHeight = CURSES[taunt.kind].height * 1.18;
  const screenX = boss.x - camera;
  const popY = reducedMotion ? 0 : (1 - enterT) * 14;
  const anchorY = Math.max(96, boss.y - bossHeight - 36) + popY;

  c.save();
  c.globalAlpha *= alpha;
  c.font = '800 15px "Songti SC","Noto Serif CJK SC",system-ui,sans-serif';
  const quoteText = `「${taunt.text}」`;
  const textW = Math.min(286, c.measureText(quoteText).width);
  const badgeW = 44;
  const padX = 14;
  const boxW = Math.max(170, badgeW + textW + padX * 2 + 10);
  const boxH = 38;
  const clampedX = Math.max(boxW * 0.5 + 18, Math.min(canvasWidth - boxW * 0.5 - 18, screenX));
  const left = clampedX - boxW * 0.5;
  const top = anchorY - boxH;
  const tailX = Math.max(left + 22, Math.min(left + boxW - 22, screenX));

  // Slanted dark anime taunt callout panel with sharp pointer tail.
  c.beginPath();
  c.moveTo(left + 10, top);
  c.lineTo(left + boxW, top);
  c.lineTo(left + boxW - 10, top + boxH);
  c.lineTo(tailX + 8, top + boxH);
  c.lineTo(tailX, top + boxH + 10);
  c.lineTo(tailX - 7, top + boxH);
  c.lineTo(left, top + boxH);
  c.closePath();

  const fill = c.createLinearGradient(left, top, left + boxW, top + boxH);
  fill.addColorStop(0, '#160d1ef2');
  fill.addColorStop(1, '#0d0914eb');
  c.fillStyle = fill;
  c.fill();

  c.lineWidth = 2;
  c.strokeStyle = accent;
  c.stroke();

  // Action pill badge (格挡 / 瞬移) on the left.
  c.fillStyle = accent;
  c.beginPath();
  c.moveTo(left + 12, top + 7);
  c.lineTo(left + 12 + badgeW, top + 7);
  c.lineTo(left + 7 + badgeW, top + boxH - 7);
  c.lineTo(left + 7, top + boxH - 7);
  c.closePath();
  c.fill();

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '900 12px system-ui,sans-serif';
  c.fillStyle = '#0d0815';
  c.fillText(taunt.tag, left + 9.5 + badgeW * 0.5, top + boxH * 0.5 + 0.5);

  // Taunt line text.
  c.textAlign = 'left';
  c.font = '800 15px "Songti SC","Noto Serif CJK SC",system-ui,sans-serif';
  c.lineWidth = 3;
  c.strokeStyle = '#07040d';
  c.strokeText(quoteText, left + badgeW + 20, top + boxH * 0.5 + 0.5, textW + 6);
  c.fillStyle = '#fff5fb';
  c.fillText(quoteText, left + badgeW + 20, top + boxH * 0.5 + 0.5, textW + 6);

  c.restore();
}
