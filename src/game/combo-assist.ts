import { SKILL_ACTIONS, type BattleState, type SkillAction } from './types';

export class ComboAssist {
  private lastStrike = false;
  private slot: number | null = null;

  next(state: BattleState, held: boolean, manual: boolean): SkillAction | undefined {
    if (!held || state.phase !== 'fight') {
      this.lastStrike = false;
      this.slot = null;
      return;
    }
    const { pose, grounded, energy, x, facing, cooldowns, hp, maxHp } = state.player;
    if (pose !== null) {
      if (pose.action === 'attack' && 'combo' in pose && pose.combo === 3) this.lastStrike = true;
      return;
    }
    if (this.lastStrike) {
      this.slot = 0;
      this.lastStrike = false;
    }
    if (manual || this.slot === null) return;
    while (this.slot < SKILL_ACTIONS.length) {
      const index: number = this.slot++;
      const skill = state.config.loadout[index];
      const action = SKILL_ACTIONS[index];
      if (skill === undefined || action === undefined || energy < skill.cost || (cooldowns[index] ?? 0) > 0) continue;
      if (skill.grounded === true && !grounded) continue;
      const minOffset = skill.kind === 'sweep' ? -skill.range : -36;
      const targets = state.enemies.filter((enemy) => {
        if (enemy.hp <= 0) return false;
        if (skill.id === 'gojo-blue' || skill.id === 'gojo-domain') return true;
        const offset = (enemy.x - x) * facing;
        if (skill.id === 'gojo-red' || skill.id === 'gojo-purple') return offset >= 0;
        return offset >= minOffset && offset <= skill.range;
      });
      if (targets.length === 0) continue;
      if (skill.kind === 'heal' && hp > maxHp * 0.72) continue;
      if (skill.id === 'geto-absorb' && !state.effects.some((effect) => effect.kind === 'summon' && effect.summon === 'spirit')) continue;
      if (skill.id === 'gojo-domain' && hp > maxHp * 0.4 && targets.length < 3) continue;
      return action;
    }
    this.slot = null;
    return undefined;
  }
}
