const keys = {
  odo: 'pearl-enhanced-odo-v1',
  custom: 'pearl-enhanced-records-v1',
  hybrid: 'pearl-enhanced-hybrid-power-v1',
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const isText = (value) => typeof value === 'string' && value.trim().length > 0
const isMiles = (value) => Number.isSafeInteger(value) && value >= 0 && value <= 9_999_999
const isDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(value + 'T12:00:00Z')
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
}

const isEntry = (entry) =>
  isObject(entry) &&
  entry.custom === true &&
  Number.isSafeInteger(entry.id) &&
  isDate(entry.date) &&
  isText(entry.title) &&
  isText(entry.shop) &&
  isText(entry.type) &&
  isText(entry.status) &&
  (entry.odo == null || isMiles(entry.odo)) &&
  (entry.amount == null || (Number.isFinite(entry.amount) && entry.amount >= 0)) &&
  Array.isArray(entry.items) &&
  entry.items.every((item) => typeof item === 'string')

const validators = {
  odo: (value) => isObject(value) && isMiles(value.miles) && isMiles(value.annual) && value.annual > 0 && isDate(value.date),
  custom: (value) => Array.isArray(value) && value.every(isEntry) && new Set(value.map((entry) => entry.id)).size === value.length,
  hybrid: (value) => typeof value === 'boolean',
}

function decode(key, raw) {
  try {
    const value = JSON.parse(raw)
    return validators[key](value) ? { valid: true, value } : { valid: false }
  } catch {
    return { valid: false }
  }
}

export function inspectStored(key, fallback) {
  try {
    const raw = localStorage.getItem(keys[key])
    if (raw === null) return { value: fallback, damaged: false }
    const result = decode(key, raw)
    return result.valid ? { value: result.value, damaged: false } : { value: fallback, damaged: true }
  } catch {
    return { value: fallback, damaged: false }
  }
}

export function read(key, fallback) {
  return inspectStored(key, fallback).value
}

export function persist(key, value) {
  try {
    if (!validators[key](value)) return false
    const storageKey = keys[key]
    const previous = localStorage.getItem(storageKey)
    // Never replace unreadable data unless the original was saved separately first.
    if (previous !== null && !decode(key, previous).valid) {
      localStorage.setItem(storageKey + '-recovery', previous)
    }
    localStorage.setItem(storageKey, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
