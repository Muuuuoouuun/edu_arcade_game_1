import test from 'node:test';
import assert from 'node:assert/strict';
import { recordGauge, resultBanner, resultStars } from './resultBadge.ts';

test('stars follow accuracy thirds', () => {
  assert.equal(resultStars(0, 0), 0);
  assert.equal(resultStars(0, 5), 0);
  assert.equal(resultStars(1, 4), 0);
  assert.equal(resultStars(5, 11), 1);
  assert.equal(resultStars(2, 3), 2);
  assert.equal(resultStars(14, 17), 2);
  assert.equal(resultStars(6, 6), 3);
});

test('banner: record first, then stars, empty round', () => {
  assert.deepEqual(resultBanner(1240, 980, 2, 17), { text: '최고 기록!', tone: 'record' });
  assert.deepEqual(resultBanner(300, 0, 1, 3), { text: '첫 기록!', tone: 'record' });
  assert.deepEqual(resultBanner(0, 0, 0, 0), { text: '다음엔 팡팡!', tone: 'try' });
  assert.deepEqual(resultBanner(500, 980, 2, 9), { text: '잘했어!', tone: 'good' });
  assert.deepEqual(resultBanner(420, 980, 1, 11), { text: '아깝다!', tone: 'try' });
});

test('gauge toward previous best', () => {
  const up = recordGauge(1240, 980);
  assert.equal(up.fill, 1); assert.ok(Math.abs(up.mark! - 980 / 1240) < 1e-9);
  assert.equal(up.left, '지난 최고 980'); assert.equal(up.right, '+260'); assert.equal(up.isNew, true);
  const low = recordGauge(420, 980);
  assert.ok(Math.abs(low.fill - 420 / 980) < 1e-9); assert.equal(low.mark, 1);
  assert.equal(low.right, '560점 더!'); assert.equal(low.isNew, false);
  assert.deepEqual(recordGauge(0, 0), { fill: 0, mark: null, left: '첫 기록에 도전', right: '', isNew: false });
  assert.equal(recordGauge(50, 0).isNew, true);
  assert.equal(recordGauge(980, 980).right, '최고와 같아요');
});
