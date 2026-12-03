import type { GameId } from '../games/engine';

/**
 * Which top chrome a screen uses. While a mini-game or the kart race is on screen the site
 * header gives way to the game's own one-line bar, so the board fits one screen.
 * 수비대 keeps its own layout, and the quiz topic picker is still a menu.
 */
export function playChrome(game: GameId | null, quizReady: boolean): 'site' | 'game' | 'own' {
  if (!game) return 'site';
  if (game === 'defense') return 'own';
  if (game === 'quiz' && !quizReady) return 'site';
  return 'game';
}
