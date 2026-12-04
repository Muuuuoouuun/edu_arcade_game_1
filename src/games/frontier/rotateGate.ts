import { MODES, SOLO_EXIT, createFrontier, type Frontier } from './engine.ts';
import { share, type GateChip, type GateInfo } from '../../components/gateView.ts';

const ICON = { defense: 'gate', command: 'flag', solo: 'gem' } as const;

/** What the rotate gate shows for a frontier battle: goals before it starts, progress once it runs. */
export function frontierGate(s: Frontier): GateInfo {
  const playing = s.phase === 'playing', coreMax = createFrontier(s.mode).coreHp;
  const core: GateChip = { icon: 'heart', text: String(playing ? s.coreHp : coreMax), fill: playing ? share(s.coreHp, coreMax) : 1 };
  const wave: GateChip = { icon: 'wave', text: playing ? `웨이브 ${Math.max(1, s.wave)}/3` : '웨이브 ×3' };
  let chips: GateChip[];
  if (s.mode === 'solo') chips = playing
    ? [{ icon: 'gem', text: `수정 ${s.crystals.length}/${SOLO_EXIT.crystals}` }, { icon: 'skull', text: `${Math.min(s.kills, SOLO_EXIT.kills)}/${SOLO_EXIT.kills}` }, { icon: 'heart', text: String(s.hero.hp), fill: share(s.hero.hp, s.hero.maxHp) }]
    : [{ icon: 'gem', text: `수정 ×${SOLO_EXIT.crystals}` }, { icon: 'skull', text: `×${SOLO_EXIT.kills}` }];
  else if (s.mode === 'command') chips = [{ icon: 'fire', text: playing ? `봉화 ${Math.round(s.beacon * 100)}%` : '봉화' }, wave, ...(playing ? [core] : [])];
  else chips = playing ? [wave, core, { icon: 'coin', text: String(s.gold) }] : [wave, core];
  return { title: MODES[s.mode].name, icon: ICON[s.mode], paused: playing, chips };
}
