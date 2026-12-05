import { GAME_INFO } from '../games/engine';
import type { GameId } from '../games/engine';
import type { GameStats, RoundRecord } from '../lib/storage';
import { MEDAL_LABEL, nearestMedal, plaqueStep, recordTickets, stepMedal, trophySummary } from '../lib/trophyRoom';
import type { Medal } from '../lib/trophyRoom';
import { Art } from './Art';
import { HubBar, Trophy } from './HubBar';
import { Icon } from './Icon';

const SHELF: GameId[] = ['math', 'word', 'memory', 'quiz', 'race', 'defense'];
const MEDAL_MARK: Record<Medal, string> = { diamond: '◆', gold: '금', silver: '은', bronze: '동' };
const n = (v: number) => v.toLocaleString('ko-KR');
const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

/** 내 기록 as a trophy room: summary stage, game pedestals (score-step medal, best plaque with the next step), recent-round tickets. */
export function Records({ rounds, stats, name, sound, onPlay, onBack, onSound, onProfile }: {
  rounds: RoundRecord[]; stats: GameStats; name: string; sound: boolean;
  onPlay: (id: GameId) => void; onBack: () => void; onSound: () => void; onProfile: () => void;
}) {
  const sum = trophySummary(rounds, stats);
  const near = nearestMedal(stats, SHELF);
  const tickets = recordTickets(rounds, 6);
  const empty = rounds.length === 0;
  return <main className={`hub trophy${empty ? ' is-first' : ''}`} id="main">
    <HubBar stars={sum.stars} sound={sound} name={name} onSound={onSound} onProfile={onProfile} onBack={onBack}/>
    <section className="tr-stage" aria-labelledby="tr-title">
      <span className="hub-rays" aria-hidden="true"/>
      <h2 className="hub-ribbon" id="tr-title">{name}의 트로피</h2>
      <p className="tr-big" aria-label={`모은 별 ${sum.stars}개`}><span aria-hidden="true">★</span>{sum.stars.toLocaleString('ko-KR')}</p>
      {empty ? <>
        <p className="tr-label">첫 별을 모아요!</p>
        <button className="hub-go tr-go" onClick={() => onPlay('math')} aria-label="숫자 팡팡 한 판 시작">한 판!<Icon name="play" size={22}/></button>
      </> : <>
        <ul className="tr-tiles" aria-label="기록 요약">
          <li><b>{sum.plays}</b><small>판</small></li>
          <li><b>×{sum.bestCombo}</b><small>최고 콤보</small></li>
          <li><b>{sum.games}</b><small>게임</small></li>
        </ul>
        <ul className="tr-medals" aria-label={`다이아 ${sum.medals.diamond}개, 금메달 ${sum.medals.gold}개, 은메달 ${sum.medals.silver}개, 동메달 ${sum.medals.bronze}개`}>
          {(['diamond', 'gold', 'silver', 'bronze'] as Medal[]).map(m => <li key={m} aria-hidden="true"><i className={`tr-medal tr-${m}`}>{MEDAL_MARK[m]}</i>{sum.medals[m]}</li>)}
        </ul>
        {near ? <button className="tr-near" onClick={() => onPlay(near.game)} aria-label={`가장 가까운 메달: ${GAME_INFO[near.game].title} ${MEDAL_LABEL[near.next]}까지 ${n(near.toNext)}점, 도전`}>
          <Art kind={GAME_INFO[near.game].art} className="tr-near-art"/>
          <span aria-hidden="true"><b>{MEDAL_LABEL[near.next]}까지 {n(near.toNext)}점!</b><small>{GAME_INFO[near.game].title} · 가장 가까운 메달</small></span>
          <em aria-hidden="true">도전!</em>
        </button> : <p className="tr-legend" aria-hidden="true">메달 = 게임마다 점수 단계</p>}
      </>}
    </section>
    <section className="tr-shelf" aria-label="게임별 기록">
      <ul>{SHELF.map(id => {
        const info = GAME_INFO[id], played = stats[id].plays > 0, best = stats[id].best, medal = stepMedal(id, best), plaque = plaqueStep(id, best);
        const goal = plaque ? plaque.next ? `${MEDAL_LABEL[plaque.next]}까지 ${n(plaque.toNext)}점` : '최고 단계' : '';
        return <li key={id}><button className={`tr-ped hub-c-${info.color}${played ? '' : ' is-empty'}`} onClick={() => onPlay(id)}
          aria-label={`${info.title}${played ? `, 최고 ${n(best)}점, ${stats[id].plays}판${medal ? `, ${MEDAL_LABEL[medal]} 메달` : ''}${goal ? `, ${goal}` : ''}` : plaque?.next ? `, ${MEDAL_LABEL[plaque.next]} ${n(plaque.nextAt)}점 도전` : ', 아직 기록 없음'}, 플레이`}>
          {medal ? <i className={`tr-medal tr-${medal} tr-ped-medal`} aria-hidden="true">{MEDAL_MARK[medal]}</i> : plaque ? <i className="tr-medal tr-none tr-ped-medal" aria-hidden="true">?</i> : null}
          <Art kind={info.art} className="tr-ped-art"/>
          {played && plaque ? <span className={`tr-plaque has-step${plaque.next ? '' : ' is-max'}`} aria-hidden="true">
            <span className="tr-plaque-row"><Trophy/>{n(best)}<small>{plaque.next ? `${n(plaque.toNext)} 더` : '최고 단계!'}</small></span>
            <span className="tr-step"><i className="tr-step-bar"><i style={{ width: `${plaque.fill * 100}%` }}/></i>{plaque.next ? <i className={`tr-medal tr-${plaque.next} tr-step-next`}>{MEDAL_MARK[plaque.next]}</i> : null}</span>
          </span> : !played && plaque?.next ? <span className="tr-plaque is-goal" aria-hidden="true">▶ {MEDAL_LABEL[plaque.next]} {n(plaque.nextAt)} 도전</span>
          : <span className="tr-plaque" aria-hidden="true">{played ? <><Trophy/>{n(best)}</> : '?'}</span>}
          <span className={`hub-plate${info.title.length > 6 ? " is-long" : ""}`} aria-hidden="true">{info.title}</span>
        </button></li>;
      })}</ul>
    </section>
    <section className="tr-recent" aria-label="최근 판">
      <span className="tr-when" aria-hidden="true">최근</span>
      {empty ? <p className="tr-hint">첫 판을 하면 트로피가 생겨요!</p> : <ul>{tickets.map((t, i) => <li key={`${t.date}-${i}`} className="tr-ticket" aria-label={`${GAME_INFO[t.game].title} ${t.score.toLocaleString('ko-KR')}점, 별 ${t.stars}개${t.record ? ', 최고 기록' : ''}`}>
        <Art kind={GAME_INFO[t.game].art} className="tr-ticket-art"/>
        <span aria-hidden="true"><b>{t.score.toLocaleString('ko-KR')}</b><small>{starText(t.stars)}</small></span>
        {t.record ? <em aria-hidden="true">NEW!</em> : null}
      </li>)}</ul>}
    </section>
  </main>;
}
