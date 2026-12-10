import { emptyTab, validInput } from './calculator.js'

export const storageKey = 'stitch-calculator-v1'

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Calculations remain available when browser storage is unavailable.
  }
}

export function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

function restoreTab(tab, saved) {
  const blank = emptyTab(tab)
  if (typeof saved?.designNumber === 'string') blank.designNumber = saved.designNumber
  if (typeof saved?.designName === 'string') blank.designName = saved.designName
  for (const [name, section] of Object.entries(blank.sections)) {
    const prior = saved?.sections?.[name]
    section.rows = section.rows.map((row, index) =>
      row.map((fallback, column) => validInput(prior?.rows?.[index]?.[column]) ? prior.rows[index][column] : fallback),
    )
    if (validInput(prior?.margin)) section.margin = prior.margin
  }
  if (validInput(saved?.margin)) blank.margin = saved.margin
  return blank
}

export function restoreCalculators() {
  const saved = read(storageKey)
  return { SADI: restoreTab('SADI', saved?.SADI), SUAT: restoreTab('SUAT', saved?.SUAT) }
}
