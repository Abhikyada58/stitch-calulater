import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDownToLine, Calculator, Check, Clipboard, Layers3, Moon, Printer,
  RotateCcw, Scissors, Sun,
} from 'lucide-react'
import { calculateTab, emptySection, emptyTab, fields, inputLimit, materials, money, sections, summaryText, validInput } from './calculator.js'
import { read, restoreCalculators, save, storageKey } from './storage.js'
import { createReportPdf, reportFilename } from './report-pdf.js'
import reportFont from './assets/NotoSans-Regular.ttf?inline'
import './styles.css'

const standalone = window.matchMedia('(display-mode: standalone)')
const isiOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
let pendingInstall
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  pendingInstall = event
})

function Dialog({ title, close, children }) {
  const dialog = useRef(null)
  useEffect(() => { dialog.current.showModal() }, [])
  return (
    <dialog ref={dialog} onCancel={close} aria-labelledby="dialog-title">
      <h2 id="dialog-title">{title}</h2>
      {children}
    </dialog>
  )
}

function InstallPWAButton() {
  const [installed, setInstalled] = useState(() => standalone.matches || !!navigator.standalone)
  const [instructions, setInstructions] = useState(false)
  useEffect(() => {
    function onInstalled() {
      pendingInstall = undefined
      setInstalled(true)
      setInstructions(false)
    }
    function onDisplayChange(event) { setInstalled(event.matches || !!navigator.standalone) }
    window.addEventListener('appinstalled', onInstalled)
    standalone.addEventListener('change', onDisplayChange)
    return () => {
      window.removeEventListener('appinstalled', onInstalled)
      standalone.removeEventListener('change', onDisplayChange)
    }
  }, [])

  async function install() {
    const prompt = pendingInstall
    if (!prompt) {
      setInstructions(true)
      return
    }
    pendingInstall = undefined
    try {
      await prompt.prompt()
      const choice = await prompt.userChoice
      if (choice.outcome === 'accepted') setInstalled(true)
    } catch {
      setInstructions(true)
    }
  }

  if (installed) return null
  return (
    <>
      <button className="header-button" onClick={install}><ArrowDownToLine size={16} /> Install App</button>
      {instructions && (
        <Dialog title="Install Stitch Calc" close={() => setInstructions(false)}>
          <p>{isiOS
            ? 'Open this page in Safari, tap Share, then choose Add to Home Screen and tap Add.'
            : 'Open the browser menu and choose Install app or Add to Home screen when available.'}</p>
          <div className="dialog-actions"><button className="primary-button" onClick={() => setInstructions(false)}>Done</button></div>
        </Dialog>
      )}
    </>
  )
}

function ThemeToggle({ dark, toggle }) {
  return <button className="header-button icon-button" onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
}

function Header({ dark, toggle }) {
  return (
    <header className="masthead">
      <div className="shell">
        <div className="navbar flex items-center justify-between gap-3">
          <div className="brand flex items-center gap-3"><span className="brand-icon"><Scissors size={21} /></span> Stitch Calc</div>
          <div className="flex items-center gap-2"><InstallPWAButton /><ThemeToggle dark={dark} toggle={toggle} /></div>
        </div>
        <div className="hero">
          <h1>Stitch Cost Calculator</h1>
          <p>Estimate embroidery costs and margins for SADI and SUAT.</p>
        </div>
      </div>
    </header>
  )
}

function MainTabs({ active, select }) {
  const names = Object.keys(sections)
  function move(event) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const next = event.key === 'Home' ? names[0] : event.key === 'End' ? names.at(-1) : names.find(name => name !== active)
    select(next)
    document.getElementById(`tab-${next}`).focus()
  }
  return (
    <div className="tabs" role="tablist" aria-label="Calculator type" onKeyDown={move}>
      {names.map(name => (
        <button key={name} role="tab" id={`tab-${name}`} aria-controls={`panel-${name}`} aria-selected={active === name} tabIndex={active === name ? 0 : -1} onClick={() => select(name)}>
          <Layers3 size={16} /> {name}
        </button>
      ))}
    </div>
  )
}

function NumericInput({ label, value, update }) {
  return (
    <input type="text" inputMode="decimal" autoComplete="off" aria-label={label} value={value}
      maxLength={inputLimit} placeholder="0"
      onChange={event => { if (validInput(event.target.value)) update(event.target.value) }} />
  )
}

function CalculatorRow({ name, material, row, total, update }) {
  return (
    <tr>
      <th scope="row">{material}</th>
      {fields.map((field, index) => (
        <td key={field}>{update
          ? <NumericInput label={`${name} ${material} ${field}`} value={row[index]} update={value => update(index, value)} />
          : row[index] || '0'}</td>
      ))}
      <td className="row-total">{money(total)}</td>
    </tr>
  )
}

function CalculatorTable({ name, rows, totals, update }) {
  return (
    <table className="calculator-table" aria-label={`${name} material costs`}>
      <colgroup><col className="material-column" /><col /><col /><col /><col className="total-column" /></colgroup>
      <thead><tr>{['Material', ...fields, 'Total'].map(field => <th key={field} scope="col">{field}</th>)}</tr></thead>
      <tbody>
        {materials.map((material, index) => <CalculatorRow key={material} name={name} material={material} row={rows[index]} total={totals[index]} update={update && ((column, value) => update(index, column, value))} />)}
      </tbody>
    </table>
  )
}

function Amount({ label, value, className = '' }) {
  return <div className={`amount ${className}`}><dt>{label}</dt><dd>{money(value)}</dd></div>
}

function MarginCalculator({ name, percentage, update, totals, overall = false }) {
  return (
    <dl className="margin-details">
      <Amount label={overall ? 'Combined subtotal including individual margins' : 'Subtotal'} value={totals.subtotal} />
      <div className="amount">
        <dt>{overall ? 'Overall margin' : 'Margin percentage'}</dt>
        <dd className="percent-input">
          {update ? <span className="percent-control">
            <NumericInput label={`${name} ${overall ? 'overall margin percentage' : 'margin percentage'}`} value={percentage} update={update} />
            <span aria-hidden="true">%</span>
          </span> : `${Number(percentage) ? percentage : '0'}%`}
        </dd>
      </div>
      <Amount label={overall ? 'Overall margin amount' : 'Margin amount'} value={totals.margin} />
      {overall && <Amount label="Grand total without margin" value={totals.withoutMargin} />}
      <Amount label={overall ? 'Grand total with margin' : 'Final amount including margin'} value={totals.final} className="final-amount" />
    </dl>
  )
}

function CalculatorSection({ name, section, totals, update }) {
  function updateRow(row, column, value) {
    update({ ...section, rows: section.rows.map((cells, index) => index === row ? cells.map((cell, field) => field === column ? value : cell) : cells) })
  }
  return (
    <section className="card">
      <div className="card-heading flex items-center justify-between gap-2">
        <h2><span className="section-icon"><Layers3 size={16} /></span>{name}</h2>
        <button className="section-reset" aria-label={`Reset ${name}`} onClick={() => update(emptySection())}><RotateCcw size={14} /><span>Reset</span></button>
      </div>
      <CalculatorTable name={name} rows={section.rows} totals={totals.rows} update={updateRow} />
      <MarginCalculator name={name} percentage={section.margin} totals={totals} update={margin => update({ ...section, margin })} />
    </section>
  )
}

function GrandTotalSummary({ active, tab, totals, update }) {
  const titleId = update ? 'summary-title' : `print-summary-${active}`
  return (
    <section className="card summary" id={update ? 'grand-total' : undefined} aria-labelledby={titleId}>
      <div className="card-heading"><h2 id={titleId}><span className="section-icon"><Calculator size={17} /></span>{active} Grand Total Summary</h2></div>
      <div className="summary-body">
        <div className="summary-breakdown">
          <table className="summary-table" aria-label={`${active} section totals`}>
            <thead><tr><th scope="col">Section</th><th scope="col">Without margin</th><th scope="col">With margin</th></tr></thead>
            <tbody>
              {sections[active].map(name => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{money(totals.breakdown[name].subtotal)}</td>
                  <td>{money(totals.breakdown[name].final)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>{money(totals.withoutMargin)}</td>
                <td>{money(totals.subtotal)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <MarginCalculator name={active} percentage={tab.margin} totals={totals} update={update} overall />
      </div>
    </section>
  )
}

function PrintReport({ name, tab, totals }) {
  return (
    <article className={`print-report print-${name.toLowerCase()}`} aria-label={`${name} calculator report`}>
      <header>
        <h1>{name} Stitch Cost Report</h1>
        <dl className="print-design">
          <div><dt>Design number</dt><dd>{tab.designNumber.trim() || '—'}</dd></div>
          <div><dt>Design name</dt><dd>{tab.designName.trim() || '—'}</dd></div>
        </dl>
      </header>
      <div className="print-sections">
        {sections[name].map(section => (
          <section key={section} className="print-section">
            <h2>{section}</h2>
            <CalculatorTable name={section} rows={tab.sections[section].rows} totals={totals.breakdown[section].rows} />
            <MarginCalculator name={section} percentage={tab.sections[section].margin} totals={totals.breakdown[section]} />
          </section>
        ))}
      </div>
      <GrandTotalSummary active={name} tab={tab} totals={totals} />
    </article>
  )
}

function App() {
  const [calculators, setCalculators] = useState(restoreCalculators)
  const [active, setActive] = useState('SADI')
  const [dark, setDark] = useState(() => read('stitch-dark') ?? window.matchMedia('(prefers-color-scheme: dark)').matches)
  const [confirm, setConfirm] = useState(false)
  const [feedback, setFeedback] = useState('')
  const tab = calculators[active]
  const totals = calculateTab(tab)

  useEffect(() => { save(storageKey, calculators) }, [calculators])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]').content = dark ? '#0d1729' : '#101e35'
    save('stitch-dark', dark)
  }, [dark])
  useEffect(() => {
    if (!feedback) return
    const timeout = setTimeout(() => setFeedback(''), 2800)
    return () => clearTimeout(timeout)
  }, [feedback])

  function updateTab(update) {
    setCalculators(previous => ({ ...previous, [active]: update(previous[active]) }))
  }

  function downloadPdf() {
    try {
      const font = reportFont.slice(reportFont.indexOf(',') + 1)
      createReportPdf(active, tab, totals, font).save(reportFilename(active, tab))
      setFeedback('PDF downloaded')
    } catch (error) {
      console.error('PDF download failed', error)
      setFeedback('Could not download the PDF. Use Print to save a PDF.')
    }
  }

  async function copy() {
    const text = summaryText(active, tab, totals)
    try {
      if (!navigator.clipboard?.writeText) {
        const field = document.createElement('textarea')
        field.value = text
        field.className = 'clipboard-fallback'
        document.body.append(field)
        field.select()
        try {
          if (!document.execCommand('copy')) throw new Error('Copy unavailable')
        } finally {
          field.remove()
        }
      } else {
        await navigator.clipboard.writeText(text)
      }
      setFeedback('Summary copied')
    } catch {
      setFeedback('Could not copy the summary')
    }
  }

  return (
    <>
      <Header dark={dark} toggle={() => setDark(value => !value)} />
      <main className="shell workspace">
        <div className="toolbar">
          <MainTabs active={active} select={name => { setActive(name); setFeedback('') }} />
          <div className="actions">
            <button onClick={copy}><Clipboard size={16} /> <span>Copy summary</span></button>
            <button onClick={() => window.print()}><Printer size={16} /> <span>Print</span></button>
            <button onClick={downloadPdf}><ArrowDownToLine size={16} /> <span>Download PDF</span></button>
            <button className="reset-all" onClick={() => setConfirm(true)}><RotateCcw size={16} /> <span>Reset all</span></button>
          </div>
        </div>
        <h2 className="workspace-heading">{active} Calculator</h2>
        {Object.keys(sections).map(name => (
          <div key={name} role="tabpanel" id={`panel-${name}`} aria-labelledby={`tab-${name}`} hidden={active !== name}>
            {active === name && (
              <>
                <div className="card design-fields">
                  <label>Design number<input type="text" value={tab.designNumber} onChange={event => {
                    const designNumber = event.target.value
                    updateTab(previous => ({ ...previous, designNumber }))
                  }} /></label>
                  <label>Design name<input type="text" value={tab.designName} onChange={event => {
                    const designName = event.target.value
                    updateTab(previous => ({ ...previous, designName }))
                  }} /></label>
                </div>
                <div className="cards grid grid-cols-1 lg:grid-cols-2">
                  {sections[active].map(section => (
                    <CalculatorSection key={section} name={section} section={tab.sections[section]} totals={totals.breakdown[section]}
                      update={value => updateTab(previous => ({ ...previous, sections: { ...previous.sections, [section]: value } }))} />
                  ))}
                </div>
                <GrandTotalSummary active={active} tab={tab} totals={totals} update={margin => updateTab(previous => ({ ...previous, margin }))} />
              </>
            )}
          </div>
        ))}
      </main>
      <PrintReport name={active} tab={tab} totals={totals} />
      <a className="mobile-total" href="#grand-total"><span>{active} Grand Total</span><strong>{money(totals.final)}</strong></a>
      <div role="status" className={feedback ? 'feedback' : 'sr-only'}>{feedback && <><Check size={16} />{feedback}</>}</div>
      {confirm && (
        <Dialog title={`Reset all ${active} values?`} close={() => setConfirm(false)}>
          <p>This clears the design details, material inputs, and margins for {active}.</p>
          <div className="dialog-actions">
            <button autoFocus onClick={() => setConfirm(false)}>Cancel</button>
            <button className="danger-button" onClick={() => { updateTab(() => emptyTab(active)); setConfirm(false) }}>Reset all</button>
          </div>
        </Dialog>
      )}
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)

