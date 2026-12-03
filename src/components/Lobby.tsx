import { GAME_INFO } from '../games/engine';
import type { GameId } from '../games/engine';
import type { GameStats, RoundRecord } from '../lib/storage';
import { dailyChallenge, starTotal } from '../lib/hubLobby';
import { Art } from './Art';
import { Icon } from './Icon';

const CARDS: GameId[] = ['math', 'word', 'memory', 'quiz', 'race', 'defense'];

const Trophy = ({ size = 14 }: { size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="hub-trophy"><path d="M7 3h10v6a5 5 0 0 1-10 0Zm5 11v5m-4 2h8M7 5H3.5v2.5A3.5 3.5 0 0 0 7 11m10-6h3.5v2.5A3.5 3.5 0 0 1 17 11"/></svg>;

/** Mini-game hub as a game lobby: top bar, today's challenge and a rail of game cards. */
export function Lobby({ rounds, stats, sound, name, onPlay, onRecords, onSound, onProfile, now = Date.now() }: {
  rounds: RoundRecord[]; stats: GameStats; sound: boolean; name: string; now?: number;
  onPlay: (id: GameId) => void; onRecords: () => void; onSound: () => void; onProfile: () => void;
}) {
  const daily = dailyChallenge(now, stats, rounds);
  const stars = starTotal(rounds);
  const info = GAME_INFO[daily.game];
  const goalText = daily.first ? (daily.done ? '첫 판 완료!' : '첫 판을 끝까지!') : daily.done ? '오늘의 별 획득!' : null;
  return <main className={`hub${daily.newPlayer ? ' is-first' : ''}`} id="main">
    <header className="hub-bar">
      <h1 className="hub-logo"><span className="hub-logo-mark" aria-hidden="true"><Icon name="gamepad" size={20}/></span>PLAYGROUND</h1>
      <span className="hub-stars" role="img" aria-label={`모은 별 ${stars}개`}><span aria-hidden="true">★</span><b aria-hidden="true">{stars.toLocaleString('ko-KR')}</b></span>
      <button className="hub-sq" onClick={onRecords} aria-label="내 기록"><Trophy size={22}/></button>
      <button className="hub-sq" onClick={onSound} aria-label={sound ? '효과음 끄기' : '효과음 켜기'} aria-pressed={sound}><Icon name={sound ? 'sound' : 'muted'} size={22}/></button>
      <button className="hub-sq hub-profile" onClick={onProfile} aria-label={`${name} 프로필 수정`}><Icon name="user" size={22}/></button>
    </header>
    <section className={`hub-daily${daily.done ? ' is-done' : ''}`} aria-labelledby="hub-daily-title">
      <span className="hub-rays" aria-hidden="true"/>
      <span className="hub-ribbon">오늘의 도전</span>
      {daily.newPlayer ? <span className="hub-bubble" aria-hidden="true">여기부터 한 판!</span> : null}
      <Art kind={info.art} className="hub-daily-art"/>
      <div className="hub-daily-copy">
        <h2 id="hub-daily-title">{info.title}</h2>
        {goalText ? <p className="hub-goal-text">{goalText}</p> : <p className="hub-goal-text"><b>{daily.goal.toLocaleString('ko-KR')}점</b> 넘기면 ★</p>}
        {daily.first ? null : <div className="hub-goal" role="img" aria-label={`오늘 최고 ${daily.today.toLocaleString('ko-KR')}점, 목표 ${daily.goal.toLocaleString('ko-KR')}점`}>
          <i style={{ width: `${daily.fill * 100}%` }}/><em aria-hidden="true">★</em>
        </div>}
      </div>
      <button className="hub-go" onClick={() => onPlay(daily.game)} aria-label={`오늘의 도전 ${info.title} 시작`}>{daily.done ? '한 번 더!' : '도전!'}<Icon name="play" size={22}/></button>
    </section>
    <section className="hub-rail" aria-label="게임 고르기">
      <ul>
        {CARDS.map(id => {
          const game = GAME_INFO[id];
          const played = stats[id].plays > 0;
          const showBest = id !== 'defense' && played;
          return <li key={id}><button className={`hub-card hub-c-${game.color}`} onClick={() => onPlay(id)} aria-label={`${game.title}${showBest ? `, 최고 ${stats[id].best.toLocaleString('ko-KR')}점` : !played ? ', 새 게임' : ''}`}>
            {showBest ? <span className="hub-best" aria-hidden="true"><Trophy/>{stats[id].best.toLocaleString('ko-KR')}</span> : null}
            {!played ? <span className="hub-new" aria-hidden="true">NEW</span> : null}
            <Art kind={game.art} className="hub-card-art"/>
            <span className="hub-plate" aria-hidden="true">{game.title}</span>
          </button></li>;
        })}
        <li><a className="hub-card hub-c-forest hub-card-proto" href="prototype/3d_game.html" aria-label="3D 카드 수비대, 실험 중인 게임">
          <span className="hub-tag" aria-hidden="true">실험 · 3D</span>
          <Art kind="defense" className="hub-card-art"/>
          <span className="hub-plate" aria-hidden="true">3D 카드 수비대</span>
        </a></li>
      </ul>
    </section>
  </main>;
}
