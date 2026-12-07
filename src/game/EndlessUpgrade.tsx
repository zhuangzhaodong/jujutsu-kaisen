import { Pause, Shield, Sparkles, Swords } from 'lucide-react';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { UPGRADES } from './endless';
import type { EndlessState, UpgradeId } from './types';
import './EndlessUpgrade.css';

const icons = { strike: Swords, technique: Sparkles, survival: Shield };

export function EndlessUpgradeHistory({ upgrades }: { upgrades: EndlessState['upgrades'] }) {
  const ranks = (Object.keys(upgrades) as UpgradeId[]).flatMap((id) => {
    const rank = upgrades[id] ?? 0;
    return rank > 0 ? [{ id, rank }] : [];
  });
  if (ranks.length === 0) return null;

  return (
    <ul className="endless-ranks" data-testid="endless-upgrade-history" aria-label="已获得的强化">
      {ranks.map(({ id, rank }) => (
        <li key={id} data-style={UPGRADES[id].style}>
          {UPGRADES[id].title} <b>{rank} 阶</b>
        </li>
      ))}
    </ul>
  );
}

export function EndlessUpgrade({ run, onSelect, onPause }: { run: EndlessState; onSelect: (id: UpgradeId) => void; onPause: () => void }) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>('.upgrade-choice')?.focus({ preventScroll: true });
  }, []);

  function keepFocus(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Tab') return;
    const buttons = panel.current?.querySelectorAll('button');
    const first = buttons?.item(0);
    const last = buttons?.item(buttons.length - 1);
    const next = event.shiftKey ? last : first;
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      next?.focus();
    }
  }

  return (
    <div className="endless-draft">
      <section ref={panel} data-testid="endless-upgrade" role="dialog" aria-modal="true" aria-labelledby="endless-upgrade-title" onKeyDown={keepFocus}>
        <header>
          <div>
            <p>第 {run.cleared} 波已清</p>
            <h2 id="endless-upgrade-title">选择一项强化</h2>
          </div>
          <button type="button" className="endless-pause" data-testid="pause-endless-upgrade" aria-label="暂停无尽挑战" onClick={onPause}>
            <Pause size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="upgrade-choices">
          {run.choices.map((id, index) => {
            const upgrade = UPGRADES[id];
            const Icon = icons[upgrade.style];
            const rank = run.upgrades[id] ?? 0;
            const key = String(index + 1);
            return (
              <button
                key={id}
                type="button"
                className="upgrade-choice"
                data-testid={`upgrade-choice-${id}`}
                data-style={upgrade.style}
                aria-keyshortcuts={key}
                onClick={() => {
                  onSelect(id);
                }}
              >
                <span className="upgrade-choice-mark">
                  <Icon size={20} aria-hidden="true" />
                  <kbd aria-hidden="true">{key}</kbd>
                </span>
                <strong>{upgrade.title}</strong>
                <span>{upgrade.description}</span>
                <small>
                  {rank} 阶 → {rank + 1} 阶 <span>／ 上限 {upgrade.maxRank}</span>
                </small>
              </button>
            );
          })}
        </div>
        <EndlessUpgradeHistory upgrades={run.upgrades} />
      </section>
    </div>
  );
}
