'use client'
import { useState, useEffect } from 'react'
import { Globe, CheckCircle, XCircle } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'

export default function Route53Page() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/route53').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  return (
    <div>
      <PageHeader title="Route 53 DNS" subtitle="Hosted zones and health checks" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="Hosted Zones" value={data?.summary?.zones ?? '—'} icon={<Globe size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Health Checks" value={data?.summary?.healthChecks ?? '—'} icon={<CheckCircle size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
        <StatCard title="Healthy" value={data?.summary?.healthyChecks ?? '—'} icon={<CheckCircle size={20} />} iconColor="var(--green)" iconBg="var(--green-subtle)" loading={loading} />
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>Hosted Zones</div>
        <table className="data-table">
          <thead><tr><th>Zone Name</th><th>Type</th><th>Record Count</th><th>Comment</th></tr></thead>
          <tbody>
            {data?.hostedZones?.map((z: any) => (
              <tr key={z.id}>
                <td style={{ fontFamily: 'monospace', fontWeight: 500, color: 'var(--text-primary)', fontSize: 13 }}>{z.name}</td>
                <td><span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: z.private ? 'var(--purple-subtle)' : 'var(--blue-subtle)', color: z.private ? 'var(--purple)' : 'var(--blue)' }}>{z.private ? 'Private' : 'Public'}</span></td>
                <td>{z.recordCount}</td>
                <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{z.comment || '—'}</td>
              </tr>
            ))}
            {(!data?.hostedZones || data.hostedZones.length === 0) && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No hosted zones found</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>Health Checks</div>
        <table className="data-table">
          <thead><tr><th>Endpoint</th><th>Type</th><th>Port</th><th>Path</th><th>Status</th></tr></thead>
          <tbody>
            {data?.healthChecks?.map((h: any) => (
              <tr key={h.id}>
                <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-primary)', fontWeight: 500 }}>{h.endpoint || '—'}</td>
                <td><span style={{ fontFamily: 'monospace', fontSize: 11 }}>{h.type}</span></td>
                <td>{h.port || '—'}</td>
                <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{h.path || '/'}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {h.healthy ? <CheckCircle size={14} color="var(--green)" /> : <XCircle size={14} color="var(--red)" />}
                    <span style={{ fontSize: 12, color: h.healthy ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>{h.healthy ? 'Healthy' : 'Unhealthy'}</span>
                  </div>
                </td>
              </tr>
            ))}
            {(!data?.healthChecks || data.healthChecks.length === 0) && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No health checks configured</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
