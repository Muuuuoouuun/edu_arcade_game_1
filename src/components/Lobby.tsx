import type React from 'react';
import { GAME_INFO } from '../games/engine';
import type { GameId } from '../games/engine';
import type { GameStats, RoundRecord } from '../lib/storage';
import { dailyChallenge, dailyLadder, dailyReach, dailyRotation, hubCards, medalShelf, starTotal, stepText } from '../lib/hubLobby';
import { MEDAL_LABEL, type Medal } from '../lib/trophyRoom';
import { Art } from './Art';
import { Icon } from './Icon';
import { HubBar, Trophy } from './HubBar';

const CARDS: GameId[] = ['math', 'word', 'memory', 'quiz', 'race', 'defense'];
const MARK: Record<Medal, string> = { diamond: '◆', gold: '금', silver: '은', bronze: '동' };
const n = (v: number) => v.toLocaleString('ko-KR');
/** Short names for the 5일 도전표 chips (design loop 134). */
const SHORT: Partial<Record<GameId, string>> = { math: '숫자', word: '워드', memory: '짝꿍', quiz: '상식', race: '카트' };


/** Mini-game hub as a game lobby: top bar, today's challenge and a rail of game cards. */
export function Lobby({ rounds, stats, sound, name, onPlay, onRecords, onSound, onProfile, now = Date.now() }: {
  rounds: RoundRecord[]; stats: GameStats; sound: boolean; name: string; now?: number;
  onPlay: (id: GameId) => void; onRecords: () => void; onSound: () => void; onProfile: () => void;
}) {
  const daily = dailyChallenge(now, stats, rounds);
  const rotation = dailyRotation(now, daily.game);
  const ladder = dailyLadder(daily, stats[daily.game]?.best ?? 0), reach = ladder ? null : dailyReach(daily, stats[daily.game]?.best ?? 0);
  const stars = starTotal(rounds);
  const info = GAME_INFO[daily.game];
  const cards = hubCards(stats, CARDS), shelf = medalShelf(cards);
  const goalText = daily.first ? (daily.done ? '첫 판 완료!' : '첫 판을 끝까지!') : daily.done ? '오늘의 별 획득!' : null;
  return <main className={`hub${daily.newPlayer ? ' is-first' : ''}`} id="main">
    <HubBar stars={stars} sound={sound} name={name} onSound={onSound} onProfile={onProfile} onRecords={onRecords}/>
    <section className={`hub-daily${daily.done ? ' is-done' : ''}`} aria-labelledby="hub-daily-title">
      <span className="hub-rays" aria-hidden="true"/>
      <span className="hub-ribbon">오늘의 도전</span>
      {daily.newPlayer ? <span className="hub-bubble" aria-hidden="true">여기부터 한 판!</span> : null}
      <Art kind={info.art} className="hub-daily-art"/>
      <div className="hub-daily-copy">
        <h2 id="hub-daily-title">{info.title}</h2>
        {goalText ? <p className="hub-goal-text">{goalText}</p> : <p className="hub-goal-text">오늘 <b>{daily.goal.toLocaleString('ko-KR')}점</b> 넘기면 ★ 1개</p>}
        {daily.first ? null : <div className={`hub-goal${ladder ? ' is-ladder' : reach ? ' is-reach' : ''}`} role="img" aria-label={`오늘 최고 ${n(daily.today)}점, 목표 ${n(daily.goal)}점${ladder ? `, 더 가면 ${MEDAL_LABEL[ladder.medal]} 메달 ${n(ladder.at)}점` : reach ? `, 내 최고 ${n(reach.best)}점이면 넘어요` : ''}`}>
          {ladder ? <><i style={{ width: `${ladder.fill * 100}%` }}/><span className={`hub-goal-star${daily.done ? ' is-on' : ''}`} style={{ left: `${ladder.star * 100}%` }} aria-hidden="true">★</span><em className={`hub-goal-medal tr-${ladder.medal}`} aria-hidden="true">{MARK[ladder.medal]}</em></>
            : reach ? <><i style={{ width: `${reach.fill * 100}%` }}/><span className={`hub-goal-star${daily.done ? ' is-on' : ''}`} style={{ left: `${reach.star * 100}%` }} aria-hidden="true">★</span><em className="hub-goal-best" aria-hidden="true">🏆</em></>
            : <><i style={{ width: `${daily.fill * 100}%` }}/><em aria-hidden="true">★</em></>}
        </div>}
        {daily.first ? null : <p className="hub-goal-nums" aria-hidden="true">오늘 <b>{n(daily.today)}</b>점{ladder ? <s> · <u>{MEDAL_LABEL[ladder.medal]} 메달 {n(ladder.at)}</u></s> : reach && !daily.done ? <s> · <u>최고 {n(reach.best)}이면 ★!</u></s> : <s> · 내 최고 {n(stats[daily.game]?.best ?? 0)}점</s>}</p>}
        <div className="hub-days" aria-label={`도전 순서 ${rotation.order.map(g => GAME_INFO[g].title).join(', ')}. 내일은 ${GAME_INFO[rotation.tomorrow].title}`}>
          {rotation.order.map(g => <span key={g} className={g === rotation.today ? 'is-today' : g === rotation.tomorrow ? 'is-next' : undefined} data-tag={g === rotation.tomorrow && g !== rotation.today ? '내일' : undefined} aria-hidden="true">{SHORT[g]}</span>)}
          <em aria-hidden="true">내일은 {GAME_INFO[rotation.tomorrow].title} ▸</em>
        </div>
      </div>
      <button className="hub-go" onClick={() => onPlay(daily.game)} aria-label={`오늘의 도전 ${info.title} 시작`}>{daily.done ? '한 번 더!' : '도전!'}<Icon name="play" size={22}/></button>
    </section>
    <section className="hub-rail" aria-label="게임 고르기">
      <ul>
        {cards.map(c => {
          const id = c.game, game = GAME_INFO[id], st = c.step;
          const label = !c.played ? `${game.title}, 새 게임${st ? `, ${MEDAL_LABEL[st.next]} ${n(st.nextAt)}점 도전` : ''}`
            : `${game.title}, 최고 ${n(c.best)}점${c.medal ? `, ${MEDAL_LABEL[c.medal]} 메달` : ''}${st ? `, ${MEDAL_LABEL[st.next]}까지 ${n(st.toNext)}점` : c.maxed ? ', 최고 단계' : ''}${c.hot ? ', 가장 가까운 메달' : ''}`;
          const today = id === daily.game && !daily.newPlayer;
          return <li key={id}><button className={`hub-card hub-c-${game.color}${c.hot ? ' is-hot' : ''}${today ? ' is-today' : ''}${st || c.maxed ? ' has-step' : ''}`} onClick={() => onPlay(id)} aria-label={today ? `${label}, 오늘의 도전` : label}>
            {today ? <span className="hub-today" aria-hidden="true"><i>★</i>오늘</span> : null}
            {c.played && id !== 'defense' ? c.medal || st ? <span className={`hub-medal hub-nx-${st ? st.next : 'diamond'}`} style={{ '--fill': st ? st.fill : 1 } as React.CSSProperties} aria-hidden="true"><i className={c.medal ? `tr-medal tr-${c.medal}` : 'tr-medal tr-none'}>{c.medal ? MARK[c.medal] : '?'}</i><b>{n(c.best)}</b></span>
              : <span className="hub-best" aria-hidden="true"><Trophy/>{n(c.best)}</span> : null}
            {!c.played ? <span className="hub-new" aria-hidden="true">NEW</span> : null}
            {c.hot && st ? <span className="hub-hot" aria-hidden="true">▶ {n(st.toNext)} 더!</span> : null}
            <Art kind={game.art} className="hub-card-art"/>
            <span className={`hub-plate${!c.played && st ? ' is-goal' : ''}`} aria-hidden="true">
              <b>{game.title}</b>
              {!c.played && st ? <small>▶ {MEDAL_LABEL[st.next]} {n(st.nextAt)} 도전</small>
                : st ? <span className="hub-step"><i className={`tr-medal tr-${st.next}`}>{MARK[st.next]}</i><small>{stepText(st.next, st.toNext)}</small></span>
                : c.maxed ? <small className="hub-max">최고 단계!</small> : null}
            </span>
          </button></li>;
        })}
        <li><a className="hub-card hub-c-forest hub-card-proto" href="prototype/3d_game.html" aria-label="3D 카드 수비대, 실험 중인 게임">
          <span className="hub-tag" aria-hidden="true">실험 · 3D</span>
          <Art kind="defense" className="hub-card-art"/>
          <span className="hub-plate" aria-hidden="true">3D 카드 수비대</span>
        </a></li>
        {shelf.total ? <li><button className="hub-card hub-shelf" onClick={onRecords} aria-label={`내 메달장, 메달 단계 ${shelf.earned}/${shelf.total}, 내 기록 보기`}>
          <span className="hub-shelf-row" aria-hidden="true">{shelf.medals.map((m, i) => <i key={i} className={m ? `tr-medal tr-${m}` : 'tr-medal tr-none'}>{m ? MARK[m] : '?'}</i>)}</span>
          <b className="hub-shelf-count" aria-hidden="true">{shelf.earned}<small> / {shelf.total}</small></b>
          <span className="hub-plate" aria-hidden="true"><b>내 메달장</b><small>▶ 기록 보기</small></span>
        </button></li> : null}
      </ul>
    </section>
  </main>;
}
