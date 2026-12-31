import { chromium } from 'playwright-core'
import fs from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage()
  await p.goto('http://127.0.0.1:5173/')
  const results = await p.evaluate(async () => {
    const { recognize } = await import('/src/ai.ts')
    const { readLabel } = await import('/src/logic.ts')
    const fixtures = [
      ['Milk, wheat', 'Peanuts', ['Milk', 'Wheat'], ['Peanut']],
      ['Egg, salt', 'Tree nuts', ['Egg'], ['Tree nuts']],
      ['Mustard, soy', 'Sesame', ['Mustard', 'Soy'], ['Sesame']],
      ['Salmon, rice', 'Shrimp', ['Fish'], ['Shellfish']],
      ['Milk, sugar', 'Sulphites', ['Milk'], ['Sulphites']],
      ['Lait, blé', 'arachides', ['Milk', 'Wheat'], ['Peanut']],
      ['Oeufs, sucre', 'noix', ['Egg'], ['Tree nuts']],
      ['Moutarde, soja', 'sésame', ['Mustard', 'Soy'], ['Sesame']],
      ['Thon, riz', 'crevettes', ['Fish'], ['Shellfish']],
      ['Riz, eau', '', [], []],
    ]
    const outputs = []
    for (let variant = 0; variant < 3; variant++)
      for (const [i, [first, second, direct, possible]] of fixtures.entries()) {
        const c = document.createElement('canvas')
        c.width = 850
        c.height = 225
        const ctx = c.getContext('2d')
        ctx.fillStyle = '#faf8f3'
        ctx.fillRect(0, 0, c.width, c.height)
        ctx.fillStyle = variant === 2 ? '#666' : '#121212'
        if (variant === 2) ctx.filter = 'blur(2.3px)'
        ctx.font =
          variant === 0
            ? '34px Arial'
            : variant === 1
              ? '30px Georgia'
              : '24px Arial'
        ctx.fillText(
          (i >= 5 ? 'Ingrédients : ' : 'Ingredients: ') + first,
          32,
          64,
        )
        if (second) {
          const warning = i >= 5 ? 'Peut contenir' : 'May contain'
          ctx.fillText(warning + (variant === 1 ? '' : ' ' + second), 32, 125)
          if (variant === 1) ctx.fillText(second, 32, 175)
        }
        const { text, confidence } = await recognize(c.toDataURL(), () => {})
        const actual = readLabel(text)
        const same = (a, b) =>
          a.slice().sort().join('|') === b.slice().sort().join('|')
        outputs.push({
          variant,
          i,
          text,
          confidence,
          direct,
          possible,
          found: actual.found,
          may: actual.possible,
          pass: same(direct, actual.found) && same(possible, actual.possible),
        })
      }
    return outputs
  })
  if (process.argv.includes('--save'))
    fs.writeFileSync(
      new URL('../../docs/ocr-results.json', import.meta.url),
      JSON.stringify(results, null, 2) + '\n',
    )
  for (const variant of [0, 1, 2]) {
    const set = results.filter((row) => row.variant === variant)
    const passes = set.filter((row) => row.pass).length
    const flagged = set.filter((row) => row.confidence < 90).length
    console.log({
      variant,
      exactMatches: passes,
      lowConfidence: flagged,
      total: set.length,
    })
    if (
      variant === 2
        ? flagged !== set.length
        : passes !== set.length || flagged > 0
    )
      process.exitCode = 1
  }
} finally {
  await browser.close()
}
