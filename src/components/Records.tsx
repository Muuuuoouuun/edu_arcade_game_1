import { GAME_INFO } from '../games/engine';
import type { GameId } from '../games/engine';
import type { GameStats, RoundRecord } from '../lib/storage';
import { gameMedal, recentTrend, recordTickets, trophySummary } from '../lib/trophyRoom';
import type { Medal } from '../lib/trophyRoom';
import { Art } from './Art';
import { HubBar, Trophy } from './HubBar';
import { Icon } from './Icon';

const SHELF: GameId[] = ['math', 'word', 'memory', 'quiz', 'race', 'defense'];
const MEDAL_NAME: Record<Medal, string> = { gold: '금메달', silver: '은메달', bronze: '동메달' };
const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

/** 내 기록 as a trophy room: summary stage, game pedestals (medal, recent trend, best plaque), recent-round tickets. */
export function Records({ rounds, stats, name, sound, onPlay, onBack, onSound, onProfile }: {
  rounds: RoundRecord[]; stats: GameStats; name: string; sound: boolean;
  onPlay: (id: GameId) => void; onBack: () => void; onSound: () => void; onProfile: () => void;
}) {
  const sum = trophySummary(rounds);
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
        <ul className="tr-medals" aria-label={`금메달 ${sum.medals.gold}개, 은메달 ${sum.medals.silver}개, 동메달 ${sum.medals.bronze}개`}>
          {(['gold', 'silver', 'bronze'] as Medal[]).map(m => <li key={m} aria-hidden="true"><i className={`tr-medal tr-${m}`}>★</i>{sum.medals[m]}</li>)}
        </ul>
        <p className="tr-legend" aria-hidden="true">금 ★★★ · 은 ★★ · 동 ★</p>
      </>}
    </section>
    <section className="tr-shelf" aria-label="게임별 기록">
      <ul>{SHELF.map(id => {
        const info = GAME_INFO[id], played = stats[id].plays > 0, medal = gameMedal(rounds, id), trend = recentTrend(rounds, id, 5);
        return <li key={id}><button className={`tr-ped hub-c-${info.color}${played ? '' : ' is-empty'}`} onClick={() => onPlay(id)}
          aria-label={`${info.title}${played ? `, 최고 ${stats[id].best.toLocaleString('ko-KR')}점, ${stats[id].plays}판${medal ? `, ${MEDAL_NAME[medal]}` : ''}` : ', 아직 기록 없음'}, 플레이`}>
          {medal ? <i className={`tr-medal tr-${medal} tr-ped-medal`} aria-hidden="true">★</i> : null}
          {trend.length ? <span className="tr-trend" aria-hidden="true">{trend.map((v, i) => <i key={i} style={{ height: `${Math.round(4 + v * 18)}px` }}/>)}</span> : null}
          <Art kind={info.art} className="tr-ped-art"/>
          <span className="tr-plaque" aria-hidden="true">{played ? <><Trophy/>{stats[id].best.toLocaleString('ko-KR')}</> : '?'}</span>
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
