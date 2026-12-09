import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Dialog } from './components/Dialog';
import { Icon } from './components/Icon';
import { readCampaign } from './games/defense/campaign';
import { STAGE_COUNT } from './games/defense/data';
import { addRound, readSaved, saveState } from './lib/storage';
import type { RoundRecord } from './lib/storage';
import { playSound, setSound, unlockAudio } from './lib/sound';
import { NATIVE_BACK } from './lib/nativeEvents';
import { FRONTIER_SAVE_KEY, LEGION_BEST_KEY, RUSH_SAVE_KEY, frontierTitleTally, legionBest, modeCards, nextSortie, rushProgress, titleCardOrder } from './lib/titleProgress';
import type { ModeProgress } from './lib/titleProgress';

const readRush = () => { try { return rushProgress(localStorage.getItem(RUSH_SAVE_KEY)); } catch { return null; } };
const readLegion = () => { try { return legionBest(localStorage.getItem(LEGION_BEST_KEY)); } catch { return 0; } };
const readFrontier = () => { try { return frontierTitleTally(localStorage.getItem(FRONTIER_SAVE_KEY)); } catch { return frontierTitleTally(null); } };

const DefenseGame = lazy(() => import('./components/DefenseGame'));

/** The standalone game shares only legacy preferences and campaign data with the arcade. */
export default function ArcanaApp() {
  const [saved, setSaved] = useState(readSaved);
  const [campaign, setCampaign] = useState(readCampaign);
  const [playing, setPlaying] = useState<false | 'camp' | 'legion'>(false);
  const [rush] = useState(readRush);
  const [legion, setLegion] = useState(readLegion);
  const [frontier] = useState(readFrontier);
  const [settings, setSettings] = useState(false);
  const hasJourney = campaign.cleared.length > 0 || campaign.processedRuns.length > 0;
  const cards = modeCards({ rush, cleared: campaign.cleared.length, stageCount: STAGE_COUNT, journey: hasJourney, legion, frontier });
  // A returning player without a 마을 수비 save is pointed at their nearest goal instead of ‘처음이라면’ (design loop 112).
  const sortie = rush ? null : nextSortie(legion, frontier);
  // …and that card leads the row, taking the wide first slot (design loop 155 · 156).
  const ordered = titleCardOrder(cards, sortie?.mode);

  useEffect(() => { saveState(saved); setSound(saved.sound); }, [saved]);
  const finish = useCallback((record: RoundRecord) => setSaved(previous => addRound(previous, record)), []);
  const leave = useCallback(() => {
    setPlaying(false);
    setCampaign(readCampaign());
    setLegion(readLegion());
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  useEffect(() => {
    const back = (event: Event) => {
      // Native runtime gives dialogs and battle's Escape handler first refusal.
      // Only an unhandled camp back reaches here; title back may minimize the app.
      if (playing) { event.preventDefault(); leave(); }
    };
    window.addEventListener(NATIVE_BACK, back);
    return () => window.removeEventListener(NATIVE_BACK, back);
  }, [playing, leave]);
  const start = (view: 'camp' | 'legion' = 'camp') => {
    unlockAudio(); playSound('start'); setPlaying(view);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const toggleSound = () => {
    setSaved(previous => ({ ...previous, sound: !previous.sound }));
    unlockAudio();
  };

  return <div className={`arcana-app ${playing ? 'arcana-playing' : 'arcana-on-title'}`}>
    <a className="skip-link" href="#main">본문으로 바로 가기</a>
    {playing ? <Suspense fallback={<main id="main" className="arcana-loading" role="status"><span aria-hidden="true">✦</span>마을의 문을 여는 중…</main>}>
      <DefenseGame blocked={settings} sound={saved.sound} onToggleSound={toggleSound} onExit={leave} onFinish={finish} startInLegion={playing === 'legion'}/>
    </Suspense> : <main id="main" className="arcana-title">
      <div className="arcana-title-art" aria-hidden="true"/>
      <div className="arcana-title-haze" aria-hidden="true"/>
      <div className="arcana-title-content">
        <header className="arcana-title-top"><span className="arcana-world-mark">✦ THE GUARDIANS OF ARCANA</span><button className="arcana-settings-button" onClick={() => setSettings(true)} aria-label="게임 설정 열기"><SettingsIcon/></button></header>
        <div className="arcana-title-brand"><p>작은 마을에서 시작되는 큰 모험</p><span className="arcana-wordmark" aria-hidden="true">ARCANA</span><h1>아르카나 수비대</h1><div className="arcana-title-rule" aria-hidden="true"><i/>✦<i/></div></div>
        <nav className={`arcana-title-bottom arcana-mode-picker arcana-hub ${rush ? 'has-save' : 'is-first'}${sortie ? ' has-sortie' : ''}`} aria-label="플레이 모드 선택">
          {rush ? <a className="ah-go" href="/rush.html" aria-label={`마을 수비 이어하기 출전, 스테이지 ${rush.stage}, 성 레벨 ${rush.castle}`}>
            <span className="ah-crest" aria-hidden="true"><svg viewBox="0 0 58 62"><path d="M29 2 54 11v20c0 15-11 25-25 29C15 56 4 46 4 31V11z" className="ah-crest-shield"/><path d="M29 7 49 14v17c0 12-9 20-20 24C18 51 9 43 9 31V14z" className="ah-crest-inner"/></svg><b>{rush.stage}</b><small>스테이지</small></span>
            <span className="ah-go-meta" aria-hidden="true"><small>이어하기 · 마을 수비</small><strong><svg viewBox="0 0 24 24"><path d="M3 21V9h3V5h3v4h2V5h2v4h2V5h3v4h3v12h-7v-5h-4v5z"/></svg>성 Lv{rush.castle}</strong></span>
            <span className="ah-go-verb" aria-hidden="true">출전!<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg></span>
          </a> : sortie ? null : <p className="ah-bubble" aria-hidden="true">처음이라면 여기부터!</p>}
          <div className="ah-cards">
            {sortie ? <p className={`ah-bubble ah-sortie-bubble ah-sortie-${sortie.mode}`} aria-hidden="true"><span className="ah-sortie-long">{sortie.text}</span><span className="ah-sortie-short">{sortie.short}</span></p> : null}
            {ordered.map(card => {
              const body = <>
                <span className={`ah-scene ah-scene-${card.id}`} aria-hidden="true"/>
                <img className="ah-hero" src={`/arcana/title/${card.id}-hero.webp`} alt="" aria-hidden="true" decoding="async"/>
                {card.id === 'frontier' ? <span className="ah-threat" aria-hidden="true"><i/><i/><i/></span> : null}
                <ModeMark progress={card.progress}/>
                {card.tag ? <span className="ah-tag ah-tag-corner" aria-hidden="true">{card.tag}</span> : null}
                {card.isNew ? <span className="ah-new" aria-hidden="true">NEW</span> : null}
                {card.id === sortie?.mode ? <span className="ah-start ah-sortie-go" aria-hidden="true">출격!<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg></span> : null}
                {card.id === 'rush' && !rush && !sortie ? <span className="ah-start" aria-hidden="true">시작!<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg></span> : null}
                <span className="ah-plate" aria-hidden="true">{card.name}{card.id === sortie?.mode ? <small className="ah-plate-tail">· {sortie.short}</small> : null}</span>
              </>;
              const className = `ah-card ah-card-${card.id}${card.id === sortie?.mode ? ' is-sortie' : ''}`;
              const label = card.id === sortie?.mode ? `${card.label}, 다음 출격 ${sortie.text}` : sortie && card.id === 'rush' && !rush ? card.name : card.label;
              return card.id === 'rush' ? <a key={card.id} className={className} href="/rush.html" aria-label={label}>{body}</a>
                : card.id === 'frontier' ? <a key={card.id} className={className} href="/frontier.html" aria-label={label}>{body}</a>
                : <button key={card.id} className={className} onClick={() => start(card.id === 'legion' ? 'legion' : 'camp')} aria-label={label}>{body}</button>;
            })}
          </div>
        </nav>
      </div>
    </main>}
    {settings ? <Dialog title="게임 설정" className="arcana-settings-dialog" onClose={() => setSettings(false)}>
      <button className="arcana-dialog-close" onClick={() => setSettings(false)} aria-label="설정 닫기"><Icon name="close"/></button>
      <p className="arcana-eyebrow">ARCANA</p><h2>게임 설정</h2>
      <div className="arcana-setting-row"><span><strong>효과음과 진동</strong><small>공격과 결정적인 순간의 피드백</small></span><button role="switch" aria-checked={saved.sound} aria-label="효과음과 진동" onClick={toggleSound}><Icon name={saved.sound ? 'sound' : 'muted'} size={20}/>{saved.sound ? '켜짐' : '꺼짐'}</button></div>
      <p className="arcana-settings-note">진동은 지원 기기에서만 작동합니다. 기기의 동작 줄이기 설정을 사용하면 화면 연출과 진동을 줄입니다. 각 모드의 성장과 기록은 이 기기에 따로 저장됩니다.</p>
      <div className="arcana-settings-world"><strong>아르카나 수비대</strong><p>한 명의 영웅, 서로 다른 동료들.<br/>작은 마을을 지키며 넓혀 가는 판타지 원정.</p></div>
      <button className="arcana-start arcana-settings-done" onClick={() => setSettings(false)}>돌아가기</button>
    </Dialog> : null}
  </div>;
}

function ModeMark({ progress }: { progress: ModeProgress }) {
  if (!progress) return null;
  if (progress.kind === 'medal') return <>
    <span className="ah-medal" aria-hidden="true"><b>{progress.value}</b><small>최고</small></span>
    <span className="ah-next" aria-hidden="true"><span className="ah-bar"><i style={{ width: `${progress.fill * 100}%` }}/></span><b>{progress.next}</b><svg viewBox="0 0 24 24"><path d="M6 21V3M7 4h11l-3 4 3 4H7z"/></svg></span>
  </>;
  if (progress.kind === 'tag') return <span className="ah-tag" aria-hidden="true">{progress.text}</span>;
  const ratio = progress.max > 0 ? Math.min(1, progress.value / progress.max) : 0;
  return <span className="ah-progress" aria-hidden="true">
    <span className="ah-count">{progress.icon === 'star'
      ? <svg viewBox="0 0 24 24" className="ah-icon-star"><path d="M12 1.8l3 6.4 7 .8-5.2 4.8 1.4 6.9L12 17.2l-6.2 3.5 1.4-6.9L2 9l7-.8z"/></svg>
      : <svg viewBox="0 0 24 24" className="ah-icon-pin"><path d="M12 22s7-7.2 7-12.5A7 7 0 0 0 5 9.5C5 14.8 12 22 12 22z"/><circle cx="12" cy="9.5" r="2.6"/></svg>}<b>{progress.value}</b>/{progress.max}</span>
    <span className="ah-bar"><i style={{ width: `${ratio * 100}%` }}/></span>
  </span>;
}

function SettingsIcon() {
  return <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m9 3 1-2h4l1 2 2 1 2-.1 2 3-1 2v3l1 2-2 3-2-.1-2 1-1 2h-4l-1-2-2-1-2 .1-2-3 1-2V9L3 7l2-3 2 .1Z" transform="translate(0 1)"/><circle cx="12" cy="12" r="3.5"/></svg>;
}
