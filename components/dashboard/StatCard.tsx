'use client'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { ReactNode } from 'react'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: ReactNode
  iconColor?: string
  iconBg?: string
  trend?: number
  trendLabel?: string
  loading?: boolean
}

export default function StatCard({
  title, value, subtitle, icon, iconColor = 'var(--accent)',
  iconBg = 'var(--accent-subtle)', trend, trendLabel, loading,
}: StatCardProps) {
  if (loading) {
    return (
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
          <div className="skeleton" style={{ width: 40, height: 40 }} />
          <div style={{ flex: 1 }}>
            <div className="skeleton" style={{ height: 12, width: '60%', marginBottom: 6 }} />
            <div className="skeleton" style={{ height: 24, width: '40%' }} />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="card animate-fade-up" style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
            {title}
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1, marginBottom: 6 }}>
            {value}
          </div>
          {subtitle && (
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{subtitle}</div>
          )}
          {trend !== undefined && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 8 }}>
              {trend > 0 ? (
                <TrendingUp size={13} color="var(--red)" />
              ) : trend < 0 ? (
                <TrendingDown size={13} color="var(--green)" />
              ) : (
                <Minus size={13} color="var(--text-muted)" />
              )}
              <span style={{
                fontSize: 12, fontWeight: 600,
                color: trend > 0 ? 'var(--red)' : trend < 0 ? 'var(--green)' : 'var(--text-muted)',
              }}>
                {trend > 0 ? '+' : ''}{trend}%
              </span>
              {trendLabel && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{trendLabel}</span>}
            </div>
          )}
        </div>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: iconBg, color: iconColor,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          {icon}
        </div>
      </div>
    </div>
  )
}
