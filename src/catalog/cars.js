export const cars = [
  {
    id: 'toyota-rav4-2022-hybrid-se-awd',
    year: 2022, make: 'Toyota', model: 'RAV4', trim: 'Hybrid SE AWD', type: 'SUV',
    length: 180.9, width: 73, height: 67, wheelbase: 105.9, hp: 219,
    engine: '2.5 L four-cylinder hybrid', drive: 'AWD', mpg: 40,
    body: 'rav4', preview: 'pearl',
    tires: [225, 60, 18],
    source: 'https://www.toyota.com/content/dam/toyota/brochures/pdf/2022/rav4_ebrochure.pdf#page=26',
    economySource: 'https://www.fueleconomy.gov/feg/Find.do?action=sbs&id=45009',
  },
  {
    id: 'toyota-rav4-2026-hybrid-se-awd',
    year: 2026, make: 'Toyota', model: 'RAV4', trim: 'Hybrid SE AWD', type: 'SUV',
    length: 181, width: 73, height: 66.7, wheelbase: 105.9, hp: 236,
    engine: '2.5 L four-cylinder hybrid', drive: 'AWD', mpg: 42, body: 'rav4new', preview: 'rav4new',
    tires: [235, 60, 18], track: [62.8, 63.4], wheelSource: 'https://www.toyota.com/content/dam/toyotaowners/digital-owners-manual-v2/en/om0r032u/chapter/ch08se010401.html',
    source: 'https://engage.toyota.com/static/articles/2026_rav4_sales_consultant_guide/2026_RAV4_Sales_Consultant_Guide.pdf#page=4',
    economySource: 'https://www.fueleconomy.gov/feg/Find.do?action=sbs&id=50135',
  },
  {
    id: 'honda-cr-v-2025-sport-hybrid-awd',
    year: 2025, make: 'Honda', model: 'CR-V', trim: 'Sport Hybrid AWD', type: 'SUV',
    length: 184.8, width: 73.5, height: 66.5, wheelbase: 106.3, hp: 204,
    engine: '2.0 L four-cylinder hybrid', drive: 'AWD', mpg: 37,
    body: 'crv', preview: 'crv',
    tires: [235, 60, 18], track: [63.3, 63.9],
    source: 'https://hondanews.com/en-US/honda-automobiles/releases/2025-honda-cr-v-specifications-and-features',
  },
  {
    id: 'honda-cr-v-2027-sport-hybrid-awd',
    year: 2027, make: 'Honda', model: 'CR-V', trim: 'Sport Hybrid AWD', type: 'SUV',
    length: 184.8, width: 73.5, height: 66.5, wheelbase: 106.3, hp: 204,
    engine: '2.0 L four-cylinder hybrid', drive: 'AWD', mpg: 37, body: 'crv', preview: 'crv27',
    tires: [235, 60, 18], track: [63.3, 63.9],
    source: 'https://www.hondainfocenter.com/2027/cr-v/feature-guide/specifications/',
  },
  {
    id: 'honda-civic-2025-sport-hybrid-fwd',
    year: 2025, make: 'Honda', model: 'Civic', trim: 'Sport Hybrid Sedan FWD', type: 'Sedan',
    length: 184.8, width: 70.9, height: 55.7, wheelbase: 107.7, hp: 200,
    engine: '2.0 L four-cylinder hybrid', drive: 'FWD', mpg: 49, body: 'civic', preview: 'civic',
    tires: [235, 40, 18], track: [60.5, 61.6],
    source: 'https://hondanews.com/en-US/honda-automobiles/releases/2025-honda-civic-sedan-specifications-features',
  },
  {
    id: 'toyota-camry-2025-le-fwd',
    year: 2025, make: 'Toyota', model: 'Camry', trim: 'LE FWD', type: 'Sedan',
    length: 193.5, width: 72.4, height: 56.9, wheelbase: 111.2, hp: 225,
    engine: '2.5 L four-cylinder hybrid', drive: 'FWD', mpg: 51, body: 'camry', preview: 'camry',
    tires: [205, 65, 16], track: [63, 63.7],
    source: 'https://www.toyota.com/content/dam/toyota/brochures/pdf/2025/my25-camry-ebrochure.pdf#page=19',
  },
  {
    id: 'toyota-prius-2024-le-fwd',
    year: 2024, make: 'Toyota', model: 'Prius', trim: 'LE FWD', type: 'Hatchback',
    length: 181.1, width: 70.2, height: 55.9, wheelbase: 108.3, hp: 194,
    engine: '2.0 L four-cylinder hybrid', drive: 'FWD', mpg: 57, body: 'prius', preview: 'prius',
    tires: [195, 60, 17], track: [61.5, 62.2], frontOverhang: 38.3,
    source: 'https://www.toyota.com/content/dam/toyota/brochures/pdf/2024/prius_ebrochure.pdf#page=15',
  },
  {
    id: 'ford-mustang-2025-ecoboost-fastback',
    year: 2025, make: 'Ford', model: 'Mustang', trim: 'EcoBoost Fastback', type: 'Coupe',
    length: 189.4, width: 75.4, height: 55, wheelbase: 107, hp: 315,
    engine: '2.3 L turbo four-cylinder', drive: 'RWD', mpg: 26, body: 'mustang', preview: 'mustang',
    tires: [235, 55, 17], track: [62, 64.7],
    economySource: 'https://www.fueleconomy.gov/feg/noframes/48826.shtml',
    source: 'https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025_Mustang_Technical_Specs.pdf',
  },
]

const words = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '')
export const carName = ({ year, make, model }) => `${year} ${make} ${model}`

export function filterCars(query = '', { make = '', model = '', year = '', type = '' } = {}) {
  const terms = query.trim().split(/\s+/).map(words).filter(Boolean)
  return cars.filter((car) => {
    const name = words(`${carName(car)} ${car.trim} ${car.type}`)
    return (!make || car.make === make) &&
      (!model || car.model === model) &&
      (!year || String(car.year) === String(year)) &&
      (!type || car.type === type) &&
      terms.every((term) => name.includes(term))
  })
}

export const GROUND = 89
export const START = 12

export function sideProfile({ length, height, wheelbase, frontOverhang }) {
  // In this diagram, one SVG unit represents one inch. Axle separation is
  // measured; split the overhang evenly only when the front overhang is unpublished.
  const rear = frontOverhang == null ? (length - wheelbase) / 2 : length - wheelbase - frontOverhang
  return {
    length,
    height,
    roof: GROUND - height,
    rearAxle: START + rear,
    frontAxle: START + rear + wheelbase,
  }
}
