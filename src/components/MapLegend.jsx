const levels = [
  { label: 'Very Low', color: '#8BCF9B' },
  { label: 'Low', color: '#C9DF75' },
  { label: 'Moderate', color: '#F4D35E' },
  { label: 'High', color: '#F29E4C' },
  { label: 'Very High', color: '#D9534F' },
]

export function MapLegend() {
  return (
    <ul className="legend" aria-label="Flood susceptibility classification legend">
      {levels.map((level) => (
        <li key={level.label}>
          <span className="legend-swatch" style={{ backgroundColor: level.color }} />
          {level.label}
        </li>
      ))}
    </ul>
  )
}