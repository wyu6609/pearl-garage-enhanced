import React, { lazy, Suspense, useState } from 'react'
import { ArrowUpRight, Search, ScanLine } from 'lucide-react'
import { cars, carName, filterCars, GROUND, START, sideProfile } from './cars'
import './catalog.css'

const ProfileViewer = lazy(() => import('./ProfileViewer'))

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

function CarCard({ car }) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const name = carName(car)
  const hasPreview = car.body === 'crv'
  const previewId = car.id + '-preview'
  return (
    <article className="catalog-card" aria-label={name}>
      <div className="catalog-art">
        <span className="catalog-chip">{car.demo ? 'Interactive 3D' : hasPreview ? 'Dimensioned 3D preview' : 'Illustrated profile'}</span>
        <Profile car={car} />
      </div>
      <div className="catalog-card-content">
        <p className="catalog-trim">{car.type} · {car.trim}</p>
        <h2>{name}</h2>
        <dl>
          <div><dt>Length</dt><dd>{car.length} in</dd></div>
          <div><dt>Width</dt><dd>{car.width} in</dd></div>
          <div><dt>Height</dt><dd>{car.height} in</dd></div>
          <div><dt>Wheelbase</dt><dd>{car.wheelbase} in</dd></div>
          <div><dt>Power</dt><dd>{car.hp} hp</dd></div>
        </dl>
        <div className="catalog-links">
          {car.demo && <a className="primary" href={car.demo}>Open Pearl simulation</a>}
          {hasPreview && (
            <button className="secondary" type="button" aria-expanded={previewOpen} aria-controls={previewOpen ? previewId : undefined} onClick={() => setPreviewOpen(!previewOpen)}>
              {previewOpen ? 'Close 3D preview' : 'View CR-V in 3D'}
            </button>
          )}
          <a className="text-link" href={car.source} target="_blank" rel="noreferrer" aria-label={`Factory specs for ${name}`}>
            Factory specs <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
        {previewOpen && (
          <div id={previewId}>
            <PreviewBoundary>
              <Suspense fallback={<p role="status">Loading the 3D preview…</p>}>
                <ProfileViewer car={car} />
              </Suspense>
            </PreviewBoundary>
          </div>
        )}
      </div>
    </article>
  )
}

export function Directory() {
  const [query, search] = useState('')
  const [type, filter] = useState('')
  const matches = filterCars(query, type)
  const types = [...new Set(cars.map((car) => car.type))].sort()
  return (
    <section className="subpage catalog-page" aria-labelledby="catalog-heading">
      <div className="catalog-intro">
        <p className="catalog-kicker"><ScanLine size={16} aria-hidden="true" /> PEARL GARAGE · VEHICLE INDEX</p>
        <h1 id="catalog-heading">Car Library</h1>
        <p>Explore popular cars by model and trim. Compare their proportions, then take Pearl out for a drive.</p>
      </div>
      <div className="catalog-toolbar">
        <label className="search">
          <Search size={18} aria-hidden="true" />
          <input type="search" aria-label="Search cars" placeholder="Search by make, model, year or trim" value={query} onChange={(event) => search(event.target.value)} />
        </label>
        <label className="catalog-filter">Body style
          <select value={type} onChange={(event) => filter(event.target.value)}>
            <option value="">All body styles</option>
            {types.map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
      </div>
      <div className="catalog-caption">
        <strong role="status">{matches.length} {matches.length === 1 ? 'car' : 'cars'}</strong>
        <span>Shared drawing scale. Length, height and wheelbase follow factory specs; outlines are illustrative, not 1:1 scans.</span>
      </div>
      {matches.length ? (
        <div className="catalog-grid">
          {matches.map((car) => <CarCard key={car.id} car={car} />)}
        </div>
      ) : (
        <div className="empty">
          <p>No cars match those filters.</p>
          <button className="text-link" type="button" onClick={() => { search(''); filter('') }}>Clear search and filters</button>
        </div>
      )}
    </section>
  )
}
