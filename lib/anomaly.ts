export interface DataPoint {
  timestamp: string
  value: number
  [key: string]: any
}

export interface Anomaly {
  timestamp: string
  value: number
  expected: number
  deviation: number
  severity: 'low' | 'medium' | 'high'
}

/**
 * Detects anomalies using Z-score method.
 * Flags points more than `threshold` standard deviations from the mean.
 */
export function detectAnomalies(
  data: DataPoint[],
  valueKey = 'value',
  threshold = 2.5
): Anomaly[] {
  if (data.length < 5) return []

  const values = data.map(d => d[valueKey] as number)
  const mean = values.reduce((s, v) => s + v, 0) / values.length
  const stdDev = Math.sqrt(values.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / values.length)

  if (stdDev === 0) return []

  return data
    .map(d => {
      const val = d[valueKey] as number
      const zScore = Math.abs((val - mean) / stdDev)
      if (zScore < threshold) return null
      const severity: Anomaly['severity'] = zScore > 4 ? 'high' : zScore > 3 ? 'medium' : 'low'
      return {
        timestamp: d.timestamp,
        value: val,
        expected: mean,
        deviation: zScore,
        severity,
      }
    })
    .filter(Boolean) as Anomaly[]
}

/**
 * Computes a simple moving average over a window of points.
 */
export function movingAverage(data: number[], window = 5): number[] {
  return data.map((_, i) => {
    const slice = data.slice(Math.max(0, i - window + 1), i + 1)
    return slice.reduce((s, v) => s + v, 0) / slice.length
  })
}

/**
 * Returns a color and label for the current value compared to history.
 */
export function trendIndicator(current: number, history: number[]): { color: string; label: string; pct: number } {
  if (history.length === 0) return { color: 'var(--text-muted)', label: 'No data', pct: 0 }
  const avg = history.reduce((s, v) => s + v, 0) / history.length
  if (avg === 0) return { color: 'var(--text-muted)', label: 'Stable', pct: 0 }
  const pct = ((current - avg) / avg) * 100
  if (pct > 50) return { color: 'var(--red)', label: 'Spike', pct }
  if (pct > 20) return { color: 'var(--yellow)', label: 'Elevated', pct }
  if (pct < -20) return { color: 'var(--green)', label: 'Reduced', pct }
  return { color: 'var(--green)', label: 'Normal', pct }
}
