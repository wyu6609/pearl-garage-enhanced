export const defaultViewpoint = 'front'
export const viewpoints = [
  { id: 'front', label: 'Front angle' },
  { id: 'side', label: 'Side profile' },
  { id: 'rear', label: 'Rear angle' },
]

export function viewpointPosition(preset, frontAxis = 1) {
  if (preset === 'side') return [0, 1.31, 8.45]
  return [(preset === 'rear' ? -1 : 1) * frontAxis * 4.6, 2.8, 5.5]
}
