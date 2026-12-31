import test from 'node:test'
import assert from 'node:assert/strict'
import { readLabel, value, status, matchesDiet } from '../src/logic.ts'
import { meals } from '../../catalog.ts'
test('Split direct ingredients and possible traces across languages', () => {
  const label = readLabel(
    'Ingredients: milk, egg. May contain peanuts.\nPeut contenir du sésame et des noix.',
  )
  assert.deepEqual(label.found, ['Milk', 'Egg'])
  assert.deepEqual(label.possible, ['Peanut', 'Sesame', 'Tree nuts'])
  assert.deepEqual(readLabel('Contient : œufs, blé, lait.').found, [
    'Milk',
    'Egg',
    'Wheat',
  ])
  assert.deepEqual(readLabel('rice, water').found, [])
})
test('Missing ingredients, dietary tags and nutrition do not imply a match', () => {
  const meal = meals.find((m) => m.id === 'cheeseburger')!
  assert.equal(status(meal, ['Milk'], []).kind, 'danger')
  assert.equal(status(meal, ['Peanut'], []).kind, 'caution')
  assert.equal(matchesDiet(meal, ['Halal']), false)
  assert.equal(value(meal, 'Protein / $'), null)
  assert.equal(
    value({ ...meal, nutrients: { protein: 20 }, price: 5 }, 'Protein / $'),
    4,
  )
})
