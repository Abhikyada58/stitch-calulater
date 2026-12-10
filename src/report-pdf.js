import { jsPDF } from 'jspdf'
import { fields, materials, money, sections } from './calculator.js'

export function createReportPdf(name, tab, totals, font) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true })
  pdf.addFileToVFS('NotoSans-Regular.ttf', font)
  pdf.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal')
  pdf.setFont('NotoSans')
  pdf.setProperties({ title: `${name} Stitch Cost Report` })

  const ink = '#14243a'
  const muted = '#536680'
  const green = '#086045'
  const line = '#dce5ef'
  const left = 10
  const right = 200
  const width = right - left
  const gap = 4
  const cardWidth = (width - gap) / 2
  const cardHeight = 58

  function text(value, x, y, { size = 8, color = ink, align = 'left', maxWidth = width } = {}) {
    const content = String(value)
    pdf.setFontSize(size)
    const measured = pdf.getTextWidth(content)
    if (measured > maxWidth) pdf.setFontSize(size * maxWidth / measured)
    pdf.setTextColor(color)
    pdf.text(content, x, y, { align })
  }

  function rule(x, y, end) {
    pdf.setDrawColor(line)
    pdf.setLineWidth(0.25)
    pdf.line(x, y, end, y)
  }

  function amount(label, value, x, y, end, color = ink) {
    text(label, x, y, { maxWidth: (end - x) * 0.62, color })
    text(value, end, y, { align: 'right', maxWidth: (end - x) * 0.36, color })
  }

  pdf.setFillColor('#101e35')
  pdf.roundedRect(left, 10, width, 14, 2, 2, 'F')
  text(`${name} Stitch Cost Report`, 14, 19, { size: 16, color: '#ffffff' })
  text('Design number', left, 31, { color: muted })
  text(tab.designNumber.trim() || '-', 37, 31, { maxWidth: 60 })
  text('Design name', 103, 31, { color: muted })
  text(tab.designName.trim() || '-', 127, 31, { maxWidth: 73 })

  sections[name].forEach((sectionName, index) => {
    const x = left + (index % 2) * (cardWidth + gap)
    const y = 36 + Math.floor(index / 2) * (cardHeight + gap)
    const end = x + cardWidth - 3
    const section = tab.sections[sectionName]
    const result = totals.breakdown[sectionName]
    pdf.setDrawColor(line)
    pdf.roundedRect(x, y, cardWidth, cardHeight, 2, 2)
    text(sectionName, x + 3, y + 6, { size: 11 })
    const columns = [x + 3, x + 33, x + 46, x + 61, end]
    const headings = ['Material', ...fields, 'Total']
    headings.forEach((field, column) => {
      text(field, columns[column], y + 12, { align: column ? 'right' : 'left', color: muted })
    })
    rule(x + 3, y + 14, end)
    materials.forEach((material, row) => {
      const baseline = y + 18 + row * 5
      text(material, columns[0], baseline, { maxWidth: 18 })
      section.rows[row].forEach((value, column) => {
        text(value || '0', columns[column + 1], baseline, { align: 'right', maxWidth: 12 })
      })
      text(money(result.rows[row]), end, baseline, { align: 'right', maxWidth: 26 })
    })
    rule(x + 3, y + 36, end)
    amount('Subtotal', money(result.subtotal), x + 3, y + 41, end)
    amount('Section margin', `${Number(section.margin) ? section.margin : '0'}%`, x + 3, y + 46, end)
    amount('Margin amount', money(result.margin), x + 3, y + 51, end)
    amount('Total with margin', money(result.final), x + 3, y + 56, end, green)
  })

  const summaryY = 36 + Math.ceil(sections[name].length / 2) * (cardHeight + gap) + 4
  text('Grand Total Summary', left, summaryY, { size: 12 })
  rule(left, summaryY + 2, right)
  const beforeX = left + 63
  const afterX = left + cardWidth
  text('Section', left, summaryY + 7, { color: muted })
  text('Without margin', beforeX, summaryY + 7, { align: 'right', color: muted })
  text('With margin', afterX, summaryY + 7, { align: 'right', color: muted })
  const breakdownRows = sections[name].map(section => [section, totals.breakdown[section].subtotal, totals.breakdown[section].final])
  breakdownRows.push(['Total', totals.withoutMargin, totals.subtotal])
  breakdownRows.forEach(([label, before, after], index) => {
    const y = summaryY + 12 + index * 5
    text(label, left, y, { maxWidth: 34 })
    text(money(before), beforeX, y, { align: 'right', maxWidth: 24 })
    text(money(after), afterX, y, { align: 'right', maxWidth: 25, color: green })
  })
  const summaryX = left + cardWidth + gap
  amount('Combined subtotal with section margins', money(totals.subtotal), summaryX, summaryY + 7, right)
  amount('Overall margin', `${Number(tab.margin) ? tab.margin : '0'}%`, summaryX, summaryY + 13, right)
  amount('Overall margin amount', money(totals.margin), summaryX, summaryY + 19, right)
  amount('Grand total without margin', money(totals.withoutMargin), summaryX, summaryY + 25, right)
  amount('Grand total with margin', money(totals.final), summaryX, summaryY + 31, right, green)
  return pdf
}

export function reportFilename(name, { designName, designNumber }) {
  function filenamePart(value, limit) {
    const part = Array.from(value.trim().replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, '-'))
      .slice(0, limit).join('').replace(/^[.\s]+|[.\s]+$/g, '')
    return /[^-]/.test(part) ? part : ''
  }

  const label = filenamePart(designName, 40)
  const number = filenamePart(designNumber, 15)
  const filename = label || number
    ? [label, number && 'design number ' + number, name.toLowerCase()].filter(Boolean).join(' ')
    : name + '-stitch-cost'
  const safeName = /^(CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/i.test(filename)
    ? '_' + filename
    : filename
  return safeName + '.pdf'
}


