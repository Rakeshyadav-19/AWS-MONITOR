'use client'
import { useState, useEffect } from 'react'
import { Globe, TrendingUp, AlertTriangle } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'

export default function CloudFrontPage() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/cloudfront').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  const fmt = (n: number) => n > 1e6 ? `${(n/1e6).toFixed(1)}M` : n > 1e3 ? `${(n/1e3).toFixed(1)}K` : String(n)

  return (
    <div>
      <PageHeader title="CloudFront CDN" subtitle="Content Delivery Network distributions" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="Distributions" value={data?.summary?.total ?? '—'} icon={<Globe size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Enabled" value={data?.summary?.enabled ?? '—'} icon={<TrendingUp size={20} />} iconColor="var(--green)" iconBg="var(--green-subtle)" loading={loading} />
        <StatCard title="Total Requests (24h)" value={data?.summary?.totalRequests != null ? fmt(data.summary.totalRequests) : '—'} icon={<AlertTriangle size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
      </div>

      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>Distributions</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr><th>Domain / Aliases</th><th>Status</th><th>Origins</th><th>Requests (24h)</th><th>Data (GB)</th><th>Error Rate</th><th>Price Class</th></tr>
            </thead>
            <tbody>
              {data?.distributions?.map((d: any) => (
                <tr key={d.id}>
                  <td>
                    <div style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-primary)', fontWeight: 500 }}>{d.domainName}</div>
                    {d.aliases.length > 0 && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{d.aliases.join(', ')}</div>}
                  </td>
                  <td>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: d.status === 'Deployed' ? 'var(--green-subtle)' : 'var(--yellow-subtle)', color: d.status === 'Deployed' ? 'var(--green)' : 'var(--yellow)' }}>
                      {d.enabled ? d.status : 'Disabled'}
                    </span>
                  </td>
                  <td style={{ fontSize: 12 }}>{d.origins.join(', ')}</td>
                  <td style={{ fontWeight: 600 }}>{fmt(d.requests)}</td>
                  <td>{d.bytesGB}</td>
                  <td style={{ color: parseFloat(d.errorRate) > 5 ? 'var(--red)' : 'var(--text-secondary)' }}>{d.errorRate}%</td>
                  <td style={{ fontSize: 12 }}>{d.priceClass?.replace('PriceClass_', 'PC ')}</td>
                </tr>
              ))}
              {(!data?.distributions || data.distributions.length === 0) && (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No CloudFront distributions found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
