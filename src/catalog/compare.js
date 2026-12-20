export const comparisonMetrics = [
  ['length', 'Length', 'in'],
  ['width', 'Width', 'in'],
  ['height', 'Height', 'in'],
  ['wheelbase', 'Wheelbase', 'in'],
  ['hp', 'Power', 'hp'],
  ['mpg', 'EPA combined', 'mpg'],
]

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })

export function compareValues(first, second) {
  return comparisonMetrics.map(([key, label, unit]) => {
    const value = (car) => car[key] == null ? 'Not listed' : `${number.format(car[key])} ${unit}`
    const difference = first[key] == null || second[key] == null
      ? null
      : Math.round((second[key] - first[key]) * 10) / 10
    return {
      key, label, first: value(first), second: value(second),
      difference: difference == null ? '—' : difference === 0 ? 'Same' :
        `${difference > 0 ? '+' : '−'}${number.format(Math.abs(difference))} ${unit}`,
    }
  })
}

export function toggleCompare(selected, id) {
  if (selected.includes(id)) return selected.filter((entry) => entry !== id)
  return selected.length < 2 ? [...selected, id] : selected
}
