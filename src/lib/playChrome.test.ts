import assert from 'node:assert/strict';
import test from 'node:test';
import { playChrome } from './playChrome.ts';

test('the site header gives way to the game bar only while a game is on screen', () => {
  assert.equal(playChrome(null, false), 'site', 'lobby and records keep the site header');
  for (const id of ['math', 'word', 'memory', 'race'] as const) assert.equal(playChrome(id, false), 'game');
  assert.equal(playChrome('quiz', false), 'hub', 'the quiz topic picker uses the hub bar, not the site header');
  assert.equal(playChrome('quiz', true), 'game');
  assert.equal(playChrome('defense', true), 'own', '수비대 keeps its own layout');
});
