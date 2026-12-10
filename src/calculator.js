export const sections = {
  SADI: ['C-PALU', 'PALU', 'SKIRT', 'BLOUSE-FRONT', 'BLOUSE-BACK'],
  SUAT: ['TOP', 'SLEEVE', 'PLAZA', 'LESS'],
}

export const materials = ['Stitch', '2mm-Bits', '4mm-Pips', '3mm-Pals']
export const fields = ['Stitch', 'Head', 'Price']
export const inputLimit = 24
export const validInput = value =>
  typeof value === 'string' && value.length <= inputLimit && /^\d*(?:\.\d*)?$/.test(value)

export function emptySection() {
  return { rows: materials.map(() => ['', '', '']), margin: '' }
}

export function emptyTab(tab) {
  return { sections: Object.fromEntries(sections[tab].map(name => [name, emptySection()])), margin: '', designNumber: '', designName: '' }
}

const number = value => Number(value) || 0

export function withMargin(subtotal, percentage) {
  const margin = subtotal * number(percentage) / 100
  return { subtotal, margin, final: subtotal + margin }
}

export function calculateSection(section) {
  const rows = section.rows.map(([stitch, head, price], index) => {
    const total = number(stitch) * number(head) * number(price)
    return materials[index] === 'Stitch' ? total / 1000 : total
  })
  return { rows, ...withMargin(rows.reduce((sum, total) => sum + total, 0), section.margin) }
}

export function calculateTab(tab) {
  const breakdown = Object.fromEntries(Object.entries(tab.sections).map(([name, section]) => [name, calculateSection(section)]))
  const sectionTotals = Object.values(breakdown)
  const withoutMargin = sectionTotals.reduce((sum, section) => sum + section.subtotal, 0)
  const subtotal = sectionTotals.reduce((sum, section) => sum + section.final, 0)
  return { breakdown, withoutMargin, ...withMargin(subtotal, tab.margin) }
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
export const money = amount => rupees.format(amount)

export function summaryText(tab, values, totals) {
  return [
    `Stitch Cost Calculator | ${tab}`,
    ...(values.designNumber.trim() ? [`Design number: ${values.designNumber.trim()}`] : []),
    ...(values.designName.trim() ? [`Design name: ${values.designName.trim()}`] : []),
    ...sections[tab].map(name => {
      const section = totals.breakdown[name]
      return `${name}: ${money(section.subtotal)} without margin, ${money(section.final)} with ${Number(values.sections[name].margin) || 0}% section margin`
    }),
    `Combined subtotal including individual margins: ${money(totals.subtotal)}`,
    `Overall margin (${Number(values.margin) || 0}%): ${money(totals.margin)}`,
    `${tab} Grand Total without margin: ${money(totals.withoutMargin)}`,
    `${tab} Grand Total with margin: ${money(totals.final)}`,
  ].join('\n')
}
