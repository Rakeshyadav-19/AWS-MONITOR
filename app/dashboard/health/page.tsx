'use client'
import { useState, useEffect } from 'react'
import { Activity, AlertTriangle, Clock, Info } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'

export default function HealthPage() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/health').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  const catColor = (cat: string) => cat === 'issue' ? 'var(--red)' : cat === 'scheduledChange' ? 'var(--yellow)' : 'var(--blue)'
  const catBg = (cat: string) => cat === 'issue' ? 'var(--red-subtle)' : cat === 'scheduledChange' ? 'var(--yellow-subtle)' : 'var(--blue-subtle)'

  return (
    <div>
      <PageHeader title="AWS Health" subtitle="Service events and status" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      {data?.note && (
        <div style={{ background: 'var(--blue-subtle)', border: '1px solid var(--blue)', borderRadius: 10, padding: '12px 16px', marginBottom: 20, fontSize: 13, color: 'var(--blue)', display: 'flex', gap: 8 }}>
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          {data.note}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="Total Events" value={data?.summary?.total ?? '—'} icon={<Activity size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Open" value={data?.summary?.open ?? '—'} icon={<AlertTriangle size={20} />} iconColor="var(--red)" iconBg="var(--red-subtle)" loading={loading} />
        <StatCard title="Upcoming" value={data?.summary?.upcoming ?? '—'} icon={<Clock size={20} />} iconColor="var(--yellow)" iconBg="var(--yellow-subtle)" loading={loading} />
        <StatCard title="Maintenance" value={data?.summary?.maintenance ?? '—'} icon={<Clock size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
      </div>

      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>Active Events</div>
        {data?.events?.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {data.events.map((e: any, i: number) => (
              <div key={i} style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: catColor(e.eventTypeCategory), flexShrink: 0, marginTop: 6 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>{e.eventTypeCode?.replace(/_/g, ' ')}</span>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: catBg(e.eventTypeCategory), color: catColor(e.eventTypeCategory) }}>{e.eventTypeCategory}</span>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>{e.statusCode}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {e.service} · {e.region} · {e.startTime ? new Date(e.startTime).toLocaleString() : '—'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Activity size={40} style={{ opacity: 0.2, margin: '0 auto 12px' }} />
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>All systems operational</div>
            <div style={{ fontSize: 13 }}>No active AWS health events</div>
          </div>
        )}
      </div>
    </div>
  )
}
