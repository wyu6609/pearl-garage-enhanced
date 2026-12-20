import React, { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Search, ScanLine } from 'lucide-react'
import { cars, carName, filterCars, GROUND, START, sideProfile } from './cars'
import { compareValues, toggleCompare } from './compare'
import { Modal } from '../ui'
import './catalog.css'

const ProfileViewer = lazy(() => import('./ProfileViewer'))
const PearlModelViewer = lazy(() => import('./PearlModelViewer'))

class PreviewBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed
      ? <p role="status">The 3D preview couldn’t load. The car profile and specs are still available.</p>
      : this.props.children
  }
}

// Original silhouettes, drawn in a normalized box and scaled to published exterior dimensions.
const profiles = {
  rav4: 'M0 .70 L.018 .50 .14 .42 .24 .16 .37 0 .70 0 .81 .12 .88 .31 .975 .38 1 .60 1 .78 .96 .83 .045 .83 0 .77Z',
  rav4new: 'M0 .68 L.015 .53 .1 .45 .191 .31 .29 .11 .38 0 .72 0 .83 .16 .86 .29 .98 .40 1 .58 1 .76 .965 .83 .035 .83Z',
  civic: 'M0 .71 L.025 .49 .17 .41 .235 .35 .38 .085 .49 0 .67 .05 .79 .28 .94 .44 1 .58 .98 .80 .04 .84Z',
  camry: 'M0 .68 L.021 .49 .17 .39 .23 .38 .35 .14 .48 0 .66 .035 .77 .24 .84 .39 .98 .48 1 .65 .97 .81 .04 .84Z',
  crv: 'M0 .72 L.02 .52 .11 .42 .23 .33 .33 .12 .49 0 .70 .01 .79 .16 .87 .34 .97 .41 1 .61 .985 .78 .93 .82 .04 .82Z',
  prius: 'M0 .70 Q.02 .48 .15 .32 L.36 .08 Q.43 0 .52 0 Q.62 0 .71 .15 L.83 .34 .97 .53 1 .69 .97 .82 .05 .82Z',
  mustang: 'M0 .71 L.018 .52 .15 .40 .23 .35 .36 .09 Q.42 0 .55 0 .64 0 .72 .16 L.83 .34 .97 .47 1 .65 .975 .82 .04 .82Z',
}

function Profile({ car }) {
  const geometry = sideProfile(car)
  return (
    <svg className="catalog-profile" viewBox="0 0 218 106" aria-hidden="true">
      {[0, 50, 100, 150, 200].map((mark) => (
        <line key={mark} x1={START + mark} x2={START + mark} y1="12" y2={GROUND} className="catalog-gridline" />
      ))}
      <line x1={START} x2={212} y1={GROUND} y2={GROUND} className="catalog-ground" />
      <g transform={`translate(${START} ${geometry.roof}) scale(${geometry.length} ${geometry.height})`}>
        <path d={profiles[car.body]} className="catalog-silhouette" />
      </g>
      {[geometry.rearAxle, geometry.frontAxle].map((x) => (
        <g key={x}>
          <circle cx={x} cy={GROUND - 11} r="11" className="catalog-wheel" />
          <circle cx={x} cy={GROUND - 11} r="5" className="catalog-hub" />
        </g>
      ))}
      <path d={`M${START} 95v4h${geometry.length}v-4`} className="catalog-dimension" />
    </svg>
  )
}

function InlinePreview({ car, id }) {
  const panel = useRef(null)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const element = panel.current
      if (!element) return
      const nav = document.querySelector('header nav')
      const bottom = nav && getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().top : window.innerHeight
      const { top, bottom: panelBottom } = element.getBoundingClientRect()
      if (top < 16 || panelBottom > bottom - 12) element.scrollIntoView({ block: 'center' })
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <div className="catalog-inline-preview" id={id} ref={panel}>
      <PreviewBoundary>
        <Suspense fallback={<div className="catalog-3d-stage catalog-loading" role="status">Loading the 3D preview…</div>}>
          {car.preview === 'pearl' ? <PearlModelViewer car={car} /> : <ProfileViewer car={car} />}
        </Suspense>
      </PreviewBoundary>
    </div>
  )
}

function CarCard({ car, previewOpen, togglePreview, selected, comparisonFull, changeSelection }) {
  const name = carName(car)
  const hasPreview = Boolean(car.preview)
  const previewId = car.id + '-preview'
  return (
    <article className="catalog-card" aria-label={name}>
      {hasPreview ? (
        <button className="catalog-art catalog-art-link" type="button" aria-label={`${previewOpen ? 'Close' : 'Open'} ${name} 3D preview`} aria-expanded={previewOpen} aria-controls={previewOpen ? previewId : undefined} onClick={togglePreview}>
          <span className="catalog-chip">{car.preview === 'pearl' ? 'Custom 3D model' : 'Dimensioned 3D preview'}</span>
          <Profile car={car} />
        </button>
      ) : (
        <div className="catalog-art">
          <span className="catalog-chip">Illustrated profile</span>
          <Profile car={car} />
        </div>
      )}
      {previewOpen && <InlinePreview car={car} id={previewId} />}
      <div className="catalog-card-content">
        <p className="catalog-trim">{car.type} · {car.trim}</p>
        <h2>{name}</h2>
        <dl>
          <div><dt>Length</dt><dd>{car.length} in</dd></div>
          <div><dt>Width</dt><dd>{car.width} in</dd></div>
          <div><dt>Height</dt><dd>{car.height} in</dd></div>
          <div><dt>Wheelbase</dt><dd>{car.wheelbase} in</dd></div>
          <div><dt>Power</dt><dd>{car.hp} hp</dd></div>
          <div><dt>EPA combined</dt><dd>{car.mpg} mpg</dd></div>
        </dl>
        <details className="catalog-details">
          <summary>Powertrain details</summary>
          <p>{car.engine} · {car.drive}. U.S. model-year specifications; actual fuel use varies.</p>
          {car.economySource && <a className="text-link" href={car.economySource} target="_blank" rel="noreferrer">EPA fuel-economy record</a>}
        </details>
        <div className="catalog-links">
          <button className="catalog-compare-button secondary" type="button" aria-label={`Compare ${name}`}
            aria-pressed={selected} disabled={comparisonFull && !selected} onClick={changeSelection}>
            {selected ? 'In comparison' : 'Compare'}
          </button>
          {hasPreview && (
            <button className="secondary" type="button" aria-expanded={previewOpen} aria-controls={previewOpen ? previewId : undefined} onClick={togglePreview}>
              {previewOpen ? 'Close 3D preview' : `View ${car.model} in 3D`}
            </button>
          )}
          <a className="text-link" href={car.source} target="_blank" rel="noreferrer" aria-label={`Factory specs for ${name}`}>
            Factory specs <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  )
}

export function Directory() {
  const [query, search] = useState('')
  const [previewId, setPreview] = useState(null)
  const [selected, setSelected] = useState([])
  const [comparing, showComparison] = useState(false)
  const comparedCars = selected.map((id) => cars.find((car) => car.id === id))
  const [filters, setFilters] = useState({ make: '', model: '', year: '', type: '' })
  const matches = filterCars(query, filters)
  const values = (key, list = cars) => [...new Set(list.map((car) => car[key]))].sort()
  const makes = values('make')
  const models = values('model', filters.make ? cars.filter((car) => car.make === filters.make) : cars)
  const years = values('year').reverse()
  const types = values('type')
  const set = (key, value) => {
    setPreview(null)
    setFilters((previous) => {
      const next = { ...previous, [key]: value }
      if (key === 'make' && value && next.model && !cars.some((car) => car.make === value && car.model === next.model)) {
        next.model = ''
      }
      return next
    })
  }
  const reset = () => { setPreview(null); search(''); setFilters({ make: '', model: '', year: '', type: '' }) }
  return (
    <section className="subpage catalog-page" aria-labelledby="catalog-heading">
      <div className="catalog-intro">
        <p className="catalog-kicker"><ScanLine size={16} aria-hidden="true" /> PEARL GARAGE · VEHICLE INDEX</p>
        <h1 id="catalog-heading">Car Library</h1>
        <p>Explore popular cars by model and trim. Select a car to rotate its 3D model or compare factory specifications.</p>
      </div>
      <div className="catalog-toolbar">
        <label className="search">
          <Search size={18} aria-hidden="true" />
          <input type="search" aria-label="Search cars" placeholder="Search by make, model, year or trim" value={query} onChange={(event) => { setPreview(null); search(event.target.value) }} />
        </label>
        {[
          ['make', 'Make', 'All makes', makes],
          ['model', 'Model', 'All models', models],
          ['year', 'Model year', 'All years', years],
          ['type', 'Body style', 'All body styles', types],
        ].map(([key, label, placeholder, options]) => (
          <label className="catalog-filter" key={key}>{label}
            <select aria-label={label} value={filters[key]} onChange={(event) => set(key, event.target.value)}>
              <option value="">{placeholder}</option>
              {options.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="catalog-caption">
        <strong role="status">{matches.length} {matches.length === 1 ? 'car' : 'cars'}</strong>
        <span>Shared drawing scale. Length, height and wheelbase follow factory specs; outlines are illustrative, not 1:1 scans.</span>
      </div>
      {matches.length ? (
        <div className="catalog-grid">
          {matches.map((car) => (
            <CarCard key={car.id} car={car} previewOpen={previewId === car.id}
              togglePreview={() => setPreview((current) => current === car.id ? null : car.id)}
              selected={selected.includes(car.id)} comparisonFull={selected.length === 2}
              changeSelection={() => setSelected((ids) => toggleCompare(ids, car.id))} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <p>No cars match those filters.</p>
          <button className="text-link" type="button" onClick={reset}>Clear search and filters</button>
        </div>
      )}
      {selected.length > 0 && (
        <div className="catalog-compare-tray">
          <div aria-live="polite">
            <strong>{selected.length === 1 ? 'Choose one more car' : 'Ready to compare'}</strong>
            <span>{comparedCars.map(carName).join(' vs. ')}</span>
          </div>
          <button type="button" className="text-link" onClick={() => setSelected([])}>Clear</button>
          <button type="button" className="primary" disabled={selected.length !== 2} onClick={() => showComparison(true)}>Compare selected</button>
        </div>
      )}
      {comparing && comparedCars.length === 2 && (
        <Modal className="catalog-compare-dialog" title="Compare cars" close={() => showComparison(false)}>
          <p className="muted">U.S. factory specifications. Difference is the second car minus the first.</p>
          <table className="catalog-compare-table">
            <thead>
              <tr>
                <th scope="col">Spec</th>
                {comparedCars.map((car) => <th scope="col" key={car.id}>{carName(car)}<small>{car.trim}</small></th>)}
                <th scope="col">Difference</th>
              </tr>
            </thead>
            <tbody>
              {compareValues(...comparedCars).map(({ key, label, first, second, difference }) => (
                <tr key={key}>
                  <th scope="row">{label}</th><td>{first}</td><td>{second}</td><td>{difference}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="catalog-comparison-sources">
            {comparedCars.map((car) => <a className="text-link" key={car.id} href={car.source} target="_blank" rel="noreferrer">{car.year} {car.model} factory specs</a>)}
          </div>
        </Modal>
      )}
    </section>
  )
}
