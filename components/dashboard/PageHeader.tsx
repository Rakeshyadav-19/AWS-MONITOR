'use client'
import { RefreshCw } from 'lucide-react'
import { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  subtitle?: string
  onRefresh?: () => void
  refreshing?: boolean
  children?: ReactNode
}

export default function PageHeader({ title, subtitle, onRefresh, refreshing, children }: PageHeaderProps) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      marginBottom: 28, flexWrap: 'wrap', gap: 12,
    }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>{title}</h1>
        {subtitle && <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--text-muted)' }}>{subtitle}</p>}
      </div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {children}
        {onRefresh && (
          <button className="btn-secondary" onClick={onRefresh} disabled={refreshing}>
            <RefreshCw size={14} style={{ animation: refreshing ? 'spin-slow 1s linear infinite' : 'none' }} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        )}
      </div>
    </div>
  )
}
