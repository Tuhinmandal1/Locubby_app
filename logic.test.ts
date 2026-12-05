import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catchUp, daysUntil, emptyItem, itemPath, level, makesLoop, nextDue, plan, validMobile } from './src/logic.ts';

const date = (extra = {}) => ({ id: 'd', type: 'expiry' as const, title: '', due: '2027-01-20', offsets: [5], repeat: 'none' as const, anchorDay: 20, done: false, ...extra });

test('default reminder is 5 days before, at the chosen hour', () => {
  const [r] = plan([{ ...emptyItem('documents'), name: 'Passport', dates: [date()] }], 9, new Date(2026, 11, 5));
  assert.equal(new Date(r.at).getDate(), 15); assert.equal(new Date(r.at).getHours(), 9);
});
test('past, done and archived reminders are not scheduled; duplicates collapse', () => {
  const item = { ...emptyItem('x'), name: 'A', dates: [date({ offsets: [90, 5, 5] })] };
  assert.equal(plan([item], 9, new Date(2026, 11, 5)).length, 1);
  assert.equal(plan([{ ...item, archived: true }], 9, new Date(2026, 11, 5)).length, 0);
  assert.equal(plan([{ ...item, dates: [date({ done: true })] }], 9, new Date(2026, 11, 5)).length, 0);
});
test('repeating dates keep their day of month', () => {
  assert.equal(nextDue('2027-01-31', 'monthly', 31), '2027-02-28');
  assert.equal(nextDue('2027-02-28', 'monthly', 31), '2027-03-31');
  assert.equal(nextDue('2028-02-29', 'yearly', 29), '2029-02-28');
  const item = { ...emptyItem('x'), name: 'A', dates: [date({ repeat: 'monthly' })] };
  assert.equal(plan([item], 9, new Date(2026, 11, 5)).length, 4);
});
test('moving a box moves its items; loops are blocked', () => {
  const places = [{ id: 'h', name: 'Home', parentId: null }, { id: 'b', name: 'Bedroom', parentId: 'h' }, { id: 's', name: 'Store', parentId: 'h' }];
  const boxes = [{ id: 'x', name: 'Papers', placeId: 'b', boxId: null }, { id: 'y', name: 'Folder', placeId: null, boxId: 'x' }];
  const item = { placeId: null, boxId: 'y' };
  assert.deepEqual(itemPath(places, boxes, item), ['Home', 'Bedroom', 'Papers', 'Folder']);
  boxes[0] = { ...boxes[0], placeId: 's' };
  assert.deepEqual(itemPath(places, boxes, item), ['Home', 'Store', 'Papers', 'Folder']);
  assert.equal(makesLoop(boxes, 'x', 'y'), true);
});
test('day counts, colours and mobile numbers', () => {
  assert.equal(daysUntil('2026-12-08', new Date(2026, 11, 5, 23)), 3);
  assert.deepEqual([-1, 0, 6, 7, 30, 31].map(level), ['red', 'orange', 'orange', 'yellow', 'yellow', 'green']);
  assert.equal(validMobile('9876543210'), true); assert.equal(validMobile('12345'), false);
});
test('a deadline already close still gets one reminder', () => {
  const now = new Date(2026, 11, 5, 13);
  assert.equal(new Date(catchUp('2026-12-08', [5], 9, now)!).getDate(), 6);
  assert.equal(catchUp('2027-01-20', [5], 9, now), undefined);
  assert.equal(catchUp('2026-12-05', [5], 9, now), undefined);
  assert.equal(catchUp('2026-12-08', [], 9, now), undefined);
});
