import { Icon } from './Icon';

export const Trophy = ({ size = 14 }: { size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="hub-trophy"><path d="M7 3h10v6a5 5 0 0 1-10 0Zm5 11v5m-4 2h8M7 5H3.5v2.5A3.5 3.5 0 0 0 7 11m10-6h3.5v2.5A3.5 3.5 0 0 1 17 11"/></svg>;

/** Top bar shared by the hub and 내 기록: logo or back + title, star total, square buttons. */
export function HubBar({ stars, sound, name, onSound, onProfile, onRecords, onBack }: {
  stars: number; sound: boolean; name: string; onSound: () => void; onProfile: () => void;
  /** Hub: trophy button to 내 기록. */ onRecords?: () => void;
  /** 내 기록: back button and title instead of the logo. */ onBack?: () => void;
}) {
  return <header className="hub-bar">
    {onBack ? <>
      <button className="hub-sq" onClick={onBack} aria-label="게임 목록으로"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="hub-back"><path d="M15 5l-7 7 7 7"/></svg></button>
      <h1 className="hub-logo hub-title"><Trophy size={24}/>내 기록</h1>
    </> : <h1 className="hub-logo"><span className="hub-logo-mark" aria-hidden="true"><Icon name="gamepad" size={20}/></span>PLAYGROUND</h1>}
    <span className="hub-stars" role="img" aria-label={`모은 별 ${stars}개`}><span aria-hidden="true">★</span><b aria-hidden="true">{stars.toLocaleString('ko-KR')}</b></span>
    {onRecords ? <button className="hub-sq" onClick={onRecords} aria-label="내 기록"><Trophy size={22}/></button> : null}
    <button className="hub-sq" onClick={onSound} aria-label={sound ? '효과음 끄기' : '효과음 켜기'} aria-pressed={sound}><Icon name={sound ? 'sound' : 'muted'} size={22}/></button>
    <button className="hub-sq hub-profile" onClick={onProfile} aria-label={`${name} 프로필 수정`}><Icon name="user" size={22}/></button>
  </header>;
}
