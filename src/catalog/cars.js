export const cars = [
  {
    id: 'toyota-rav4-2022-hybrid-se-awd',
    year: 2022, make: 'Toyota', model: 'RAV4', trim: 'Hybrid SE AWD', type: 'SUV',
    length: 180.9, width: 73, height: 67, wheelbase: 105.9, hp: 219,
    body: 'rav4', demo: '#overview',
    source: 'https://www.toyota.com/content/dam/toyota/brochures/pdf/2022/rav4_ebrochure.pdf#page=26',
  },
  {
    id: 'honda-cr-v-2025-sport-hybrid-awd',
    year: 2025, make: 'Honda', model: 'CR-V', trim: 'Sport Hybrid AWD', type: 'SUV',
    length: 184.8, width: 73.5, height: 66.5, wheelbase: 106.3, hp: 204,
    body: 'crv',
    source: 'https://hondanews.com/en-US/honda-automobiles/releases/2025-honda-cr-v-specifications-and-features',
  },
  {
    id: 'toyota-prius-2024-le-fwd',
    year: 2024, make: 'Toyota', model: 'Prius', trim: 'LE FWD', type: 'Hatchback',
    length: 181.1, width: 70.2, height: 55.9, wheelbase: 108.3, hp: 194,
    body: 'prius',
    source: 'https://www.toyota.com/content/dam/toyota/brochures/pdf/2024/prius_ebrochure.pdf#page=15',
  },
  {
    id: 'ford-mustang-2025-ecoboost-fastback',
    year: 2025, make: 'Ford', model: 'Mustang', trim: 'EcoBoost Fastback', type: 'Coupe',
    length: 189.4, width: 75.4, height: 55, wheelbase: 107, hp: 315,
    body: 'mustang',
    source: 'https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025_Mustang_Technical_Specs.pdf',
  },
]

const words = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '')
export const carName = ({ year, make, model }) => `${year} ${make} ${model}`

export function filterCars(query = '', type = '') {
  const terms = query.trim().split(/\s+/).map(words).filter(Boolean)
  return cars.filter((car) => {
    const name = words(`${carName(car)} ${car.trim} ${car.type}`)
    return (!type || car.type === type) && terms.every((term) => name.includes(term))
  })
}

export const GROUND = 89
export const START = 12

export function sideProfile({ length, height, wheelbase }) {
  // In this diagram, one SVG unit represents one inch. Axle separation is
  // measured; distributing the remaining overhang evenly is illustrative.
  const rear = (length - wheelbase) / 2
  return {
    length,
    height,
    roof: GROUND - height,
    rearAxle: START + rear,
    frontAxle: START + rear + wheelbase,
  }
}
