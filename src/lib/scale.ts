export function scaleIngredient(ingredient: string, factor: number): string {
  if (Math.abs(factor - 1) < 0.001) return ingredient

  const tokens = ingredient.trim().split(/\s+/)
  const parseNumber = (token: string): number | null => {
    if (token.includes('/')) {
      const [numerator, denominator] = token.split('/')
      const top = Number(numerator)
      const bottom = Number(denominator)
      return Number.isFinite(top) && Number.isFinite(bottom) && bottom !== 0
        ? top / bottom
        : null
    }
    const value = Number(token.replace(',', '.'))
    return Number.isFinite(value) ? value : null
  }

  const first = parseNumber(tokens[0] ?? '')
  if (first === null) return ingredient

  let amount = first
  let consumed = 1
  if (tokens.length > 1 && tokens[1].includes('/')) {
    const fraction = parseNumber(tokens[1])
    if (fraction !== null) {
      amount += fraction
      consumed = 2
    }
  }

  amount *= factor
  const rest = tokens.slice(consumed).join(' ')
  return `${formatAmount(amount)}${rest ? ` ${rest}` : ''}`
}

function formatAmount(value: number): string {
  const rounded = Math.round(value * 4) / 4
  if (Number.isInteger(rounded)) return String(rounded)

  const whole = Math.floor(rounded)
  const fraction: Record<number, string> = {
    0.25: '1/4',
    0.5: '1/2',
    0.75: '3/4',
  }
  const text = fraction[Number((rounded - whole).toFixed(2))]
  if (!text) return rounded.toFixed(1)
  return whole === 0 ? text : `${whole} ${text}`
}
