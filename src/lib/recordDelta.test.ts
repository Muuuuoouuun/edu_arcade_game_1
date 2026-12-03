import assert from 'node:assert/strict';
import test from 'node:test';
import { recordDelta } from './recordDelta.ts';

test('recordDelta: first record, new record, tie and gap', () => {
  assert.equal(recordDelta(0, 0), '다음 판에 첫 기록을 만들어요');
  assert.equal(recordDelta(67, 0), '첫 기록!');
  assert.equal(recordDelta(1240, 980), '지난 최고 980점 → +260');
  assert.equal(recordDelta(980, 980), '최고 기록 980점과 같아요');
  assert.equal(recordDelta(860, 1980), '최고 기록까지 1,120점');
});
