import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contribution, ratingInput } from '../src/schema.ts'
const data = {
  device: crypto.randomUUID(),
  meal: 'roast',
  venue: 'sub',
  kind: 'Price update',
  note: 'Counter price',
  price: 6.19,
}
test('Reject unsupported venues, prices, votes and mismatched meals', () => {
  assert.ok(contribution.safeParse(data).success)
  for (const patch of [
    { price: 0 },
    { venue: 'mc' },
    { kind: 'Unknown' },
    { note: '' },
    { meal: 'none' },
  ])
    assert.ok(!contribution.safeParse({ ...data, ...patch }).success)
  assert.ok(!ratingInput.safeParse({ ...data, stars: 6 }).success)
  assert.ok(ratingInput.safeParse({ ...data, stars: 5 }).success)
})
