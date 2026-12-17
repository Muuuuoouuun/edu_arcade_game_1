import { GAME_INFO } from '../games/engine';
import type { GameId } from '../games/engine';
import type { GameStats, RoundRecord } from '../lib/storage';
import { MEDAL_LABEL, MEDAL_ORDER, nearestMedals, pipProgress, plaqueStep, questRanks, recordTickets, stepMedal, trophySummary } from '../lib/trophyRoom';
import type { Medal } from '../lib/trophyRoom';
import { stepText } from '../lib/hubLobby';
import { Art } from './Art';
import { HubBar, Trophy } from './HubBar';
import { Icon } from './Icon';

const SHELF: GameId[] = ['math', 'word', 'memory', 'quiz', 'race', 'defense'];
const MEDAL_MARK: Record<Medal, string> = { diamond: '◆', gold: '금', silver: '은', bronze: '동' };
const n = (v: number) => v.toLocaleString('ko-KR');
const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

/** 내 기록 as a trophy room: summary stage with the 메달 도전 board, game pedestals (score-step medal, best plaque with the four medal pips), recent-round tickets with new-medal stickers. */
export function Records({ rounds, stats, name, sound, onPlay, onBack, onSound, onProfile }: {
  rounds: RoundRecord[]; stats: GameStats; name: string; sound: boolean;
  onPlay: (id: GameId) => void; onBack: () => void; onSound: () => void; onProfile: () => void;
}) {
  const sum = trophySummary(rounds, stats);
  const quests = nearestMedals(stats, SHELF, 3);
  const ranks = questRanks(quests), lead = quests[0];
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
        <ul className="tr-cab" aria-label={`다이아 ${sum.medals.diamond}개, 금메달 ${sum.medals.gold}개, 은메달 ${sum.medals.silver}개, 동메달 ${sum.medals.bronze}개`}>
          {(['diamond', 'gold', 'silver', 'bronze'] as Medal[]).map(m => <li key={m} aria-hidden="true" data-zero={sum.medals[m] ? undefined : ''}><i className={`tr-medal tr-${m}`}>{MEDAL_MARK[m]}</i><b>{sum.medals[m]}</b><small>{MEDAL_LABEL[m]}</small></li>)}
        </ul>
        {quests.length ? <section className="tr-quests" aria-labelledby="tr-q-title">
          <h3 id="tr-q-title" className="tr-qh">메달 도전<span aria-hidden="true">{quests.length}</span></h3>
          {lead ? <button className="tr-hero" onClick={() => onPlay(lead.game)} aria-label={`다음 메달 1번, ${GAME_INFO[lead.game].title}: ${MEDAL_LABEL[lead.next]} 메달까지 ${n(lead.toNext)}점, 도전`}>
            <Art kind={GAME_INFO[lead.game].art} className="tr-hero-art"/>
            <span className="tr-hero-text" aria-hidden="true"><small>다음 메달 · {GAME_INFO[lead.game].title}</small><b><em className={`tr-hero-m tr-hm-${lead.next}`}>{MEDAL_LABEL[lead.next]}</em> 메달까지 <strong>{n(lead.toNext)}</strong>점</b><i className="tr-quest-bar"><i style={{ width: `${lead.fill * 100}%` }}/></i></span>
            <span className="tr-hero-go" aria-hidden="true">{GAME_INFO[lead.game].title} 도전!</span>
          </button> : null}
          <ol>{quests.map((q, i) => <li key={q.game} className={i === 0 ? 'is-lead' : undefined}><button className="tr-quest" onClick={() => onPlay(q.game)} aria-label={`${i + 1}번, ${GAME_INFO[q.game].title}: ${MEDAL_LABEL[q.next]}까지 ${n(q.toNext)}점, 도전`}>
            <i className="tr-q-num" aria-hidden="true">{i + 1}</i>
            <Art kind={GAME_INFO[q.game].art} className="tr-quest-art"/>
            <span className="tr-quest-text" aria-hidden="true"><b>{MEDAL_LABEL[q.next]}까지 {n(q.toNext)}</b><small>{GAME_INFO[q.game].title}</small><i className="tr-quest-bar"><i style={{ width: `${q.fill * 100}%` }}/></i></span>
            <em className="tr-quest-go" aria-hidden="true"/>
          </button></li>)}</ol>
        </section> : <p className="tr-legend" aria-hidden="true">메달 = 게임마다 점수 단계</p>}
      </>}
    </section>
    <section className="tr-shelf" aria-label="게임별 기록">
      <ul>{SHELF.map(id => {
        const info = GAME_INFO[id], played = stats[id].plays > 0, best = stats[id].best, medal = stepMedal(id, best), plaque = plaqueStep(id, best);
        const rank = ranks[id];
        const goal = plaque ? plaque.next ? `${MEDAL_LABEL[plaque.next]}까지 ${n(plaque.toNext)}점` : '최고 단계' : '';
        return <li key={id}><button className={`tr-ped hub-c-${info.color}${played ? '' : ' is-empty'}`} onClick={() => onPlay(id)}
          aria-label={`${info.title}${played ? `, 최고 ${n(best)}점, ${stats[id].plays}판${medal ? `, ${MEDAL_LABEL[medal]} 메달` : ''}${goal ? `, ${goal}` : ''}` : plaque?.next ? `, ${MEDAL_LABEL[plaque.next]} ${n(plaque.nextAt)}점 도전` : ', 아직 기록 없음'}${rank ? `, 메달 도전 ${rank}번` : ''}, 플레이`}>
          {rank ? <span className="tr-ped-quest" aria-hidden="true"><i>{rank}</i>도전</span> : null}
          {medal ? <i className={`tr-medal tr-${medal} tr-ped-medal`} aria-hidden="true">{MEDAL_MARK[medal]}</i> : plaque ? <i className="tr-medal tr-none tr-ped-medal" aria-hidden="true">?</i> : null}
          <Art kind={info.art} className="tr-ped-art"/>
          {played && plaque ? <span className={`tr-plaque has-step${plaque.next ? '' : ' is-max'}`} aria-hidden="true">
            <span className="tr-plaque-row"><Trophy/>{n(best)}<small>{plaque.next ? `${n(plaque.toNext)} 더` : '최고 단계!'}</small>{plaque.next ? <em className="tr-step-pill"><i className={`tr-medal tr-${plaque.next}`}>{MEDAL_MARK[plaque.next]}</i>{stepText(plaque.next, plaque.toNext)}</em> : null}</span>
            {plaque.next ? <span className="tr-step-mini"><i className={`tr-medal tr-${plaque.next}`}>{MEDAL_MARK[plaque.next]}</i>{n(plaque.toNext)}</span> : null}
            <span className="tr-pips"><i className="tr-pips-line"><i style={{ width: `${pipProgress(plaque) * 100}%` }}/></i>{MEDAL_ORDER.map(m => {
              const t = plaque.medal ? MEDAL_ORDER.indexOf(plaque.medal) : -1, k = MEDAL_ORDER.indexOf(m);
              return <i key={m} className={`tr-pip ${k <= t ? `tr-medal tr-${m}` : m === plaque.next ? 'is-next' : 'is-off'}`}>{MEDAL_MARK[m]}</i>;
            })}</span>
          </span> : !played && plaque?.next ? <span className="tr-plaque is-goal" aria-hidden="true">▶ {MEDAL_LABEL[plaque.next]} {n(plaque.nextAt)} 도전</span>
          : <span className="tr-plaque" aria-hidden="true">{played ? <><Trophy/>{n(best)}</> : '?'}</span>}
          <span className={`hub-plate${info.title.length > 6 ? " is-long" : ""}`} aria-hidden="true">{info.title}</span>
        </button></li>;
      })}</ul>
    </section>
    <section className="tr-recent" aria-label="최근 판">
      <span className="tr-when" aria-hidden="true">최근</span>
      {empty ? <p className="tr-hint">첫 판을 하면 트로피가 생겨요!</p> : <ul>{tickets.map((t, i) => <li key={`${t.date}-${i}`} className="tr-ticket" aria-label={`${GAME_INFO[t.game].title} ${t.score.toLocaleString('ko-KR')}점, 별 ${t.stars}개${t.medal ? `, ${MEDAL_LABEL[t.medal]} 메달 획득` : ''}`}>
        <Art kind={GAME_INFO[t.game].art} className="tr-ticket-art"/>
        <span aria-hidden="true"><b>{t.score.toLocaleString('ko-KR')}</b><small>{starText(t.stars)}</small></span>
        {t.medal ? <em className={`tr-stk tr-medal tr-${t.medal}`} aria-hidden="true">{MEDAL_MARK[t.medal]}<small>획득</small></em> : null}
      </li>)}</ul>}
    </section>
  </main>;
}
