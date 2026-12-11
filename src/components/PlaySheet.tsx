import type { ReactNode } from 'react';
import { Dialog } from './Dialog';
import { Icon } from './Icon';

/** Shared mini-game pause sheet (design loops 50 · 54 · 202): ribbon, state chips, a medal road or one tip, one go button, corner squares. */
export type SheetChip = { k?: string; icon: string; text: ReactNode; sr?: string };
export type SheetCorner = { icon: ReactNode; label: string; aria: string; onClick: () => void; pressed?: boolean };

export const DOOR = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4H6v16h8M10 12h10M16 8l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;
export const TOPICS = <svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="2.6"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></g></svg>;

export function PlaySheet({ title, ribbon, chips, tip, track, go, onGo, left, right = [] }: { title: string; ribbon: string; chips: SheetChip[]; tip?: string; track?: ReactNode; go: string; onGo: () => void; left: SheetCorner[]; right?: SheetCorner[] }) {
  const corner = (c: SheetCorner) => <button key={c.label} className="ps-sq" onClick={c.onClick} aria-label={c.aria} aria-pressed={c.pressed}>{c.icon}<small aria-hidden="true">{c.label}</small></button>;
  return <Dialog title={title} onClose={onGo} className="play-sheet">
    <h2 className="ps-ribbon">{ribbon}</h2>
    <ul className="ps-chips" aria-label="지금 상황">{chips.map((c, i) => <li key={i} data-k={c.k}><i aria-hidden="true">{c.icon}</i>{c.text}{c.sr ? <span className="sr-only">{c.sr}</span> : null}</li>)}</ul>
    {track}
    {tip ? <p className="ps-tip">{tip}</p> : null}
    <button className="ps-go" onClick={onGo}><Icon name="play"/>{go}</button>
    <nav className="ps-corner ps-left" aria-label="나가기">{left.map(corner)}</nav>
    {right.length ? <nav className="ps-corner ps-right" aria-label="설정">{right.map(corner)}</nav> : null}
  </Dialog>;
}
