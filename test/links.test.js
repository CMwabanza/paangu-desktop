'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { HOME, startUrl, isAllowed, isExternal, visibleBounds } = require('../lib/links');

test('Paangu pages stay inside, everything else goes out', () => {
  for (const u of ['https://paangu.co.ke/market', 'https://www.paangu.co.ke/', 'blob:https://paangu.co.ke/1-2']) assert.equal(isAllowed(u), true, u);
  for (const u of ['https://paangu.co.ke.evil.com/', 'http://paangu.co.ke/', 'https://wa.me/254', 'file:///C:/x.exe', 'javascript:alert(1)', 'rubbish']) assert.equal(isAllowed(u), false, u);
});
test('only safe kinds of link reach Windows', () => {
  for (const u of ['https://wa.me/254', 'mailto:a@b.co', 'tel:+254700000000']) assert.equal(isExternal(u), true, u);
  for (const u of ['file:///C:/Windows/System32/calc.exe', 'ms-settings:', 'javascript:alert(1)', 'smb://x', '']) assert.equal(isExternal(u), false, u);
});
test('the start address cannot be plain http on the internet', () => {
  assert.equal(startUrl(undefined), HOME);
  assert.equal(startUrl('http://paangu.co.ke'), HOME);
  assert.equal(startUrl('http://localhost:8000/'), 'http://localhost:8000/');
});
test('a window saved on a monitor that is gone comes back', () => {
  const one = [{ x: 0, y: 0, width: 1366, height: 728 }];
  assert.deepEqual(visibleBounds({ x: 2000, y: 50, width: 900, height: 700 }, one), { width: 900, height: 700 });
  assert.deepEqual(visibleBounds({ x: 10, y: 5, width: 900, height: 700 }, one), { x: 10, y: 5, width: 900, height: 700 });
  assert.deepEqual(visibleBounds({}, one), { width: 1280, height: 800 });
});
