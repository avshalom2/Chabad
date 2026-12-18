import test from 'node:test';
import assert from 'node:assert/strict';
import { prayerImageKey } from '../src/lib/prayer-image-cache.js';

test('image cache key changes when the content or font changes', () => {
  const font = Buffer.from('font');
  const original = prayerImageKey('weekly times 08:00', font);
  assert.equal(prayerImageKey('weekly times 08:00', font), original);
  assert.notEqual(prayerImageKey('weekly times 09:00', font), original);
  assert.notEqual(prayerImageKey('weekly times 08:00', Buffer.from('new font')), original);
});
