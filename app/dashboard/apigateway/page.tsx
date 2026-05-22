'use client'
import { useState, useEffect } from 'react'
import { Webhook, TrendingUp, AlertTriangle } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export default function APIGatewayPage() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/apigateway').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  const chartData = data?.apis?.filter((a: any) => a.requests > 0).map((a: any) => ({
    name: a.name?.length > 16 ? a.name.slice(0, 14) + '..' : a.name,
    requests: a.requests, errors4xx: a.errors4xx, errors5xx: a.errors5xx,
  })) || []

  const fmt = (n: number) => n > 1e6 ? `${(n/1e6).toFixed(1)}M` : n > 1e3 ? `${(n/1e3).toFixed(0)}K` : String(n)

  return (
    <div>
      <PageHeader title="API Gateway" subtitle="REST API metrics and traffic" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="REST APIs" value={data?.summary?.total ?? '—'} icon={<Webhook size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Total Requests (24h)" value={data?.summary?.totalRequests != null ? fmt(data.summary.totalRequests) : '—'} icon={<TrendingUp size={20} />} iconColor="var(--green)" iconBg="var(--green-subtle)" loading={loading} />
        <StatCard title="APIs with Errors" value={data?.apis?.filter((a: any) => a.errors5xx > 0).length ?? '—'} icon={<AlertTriangle size={20} />} iconColor="var(--red)" iconBg="var(--red-subtle)" loading={loading} />
      </div>

      {chartData.length > 0 && (
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600 }}>Requests & Errors per API (24h)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="requests" name="Requests" fill="#3b82f6" radius={[4,4,0,0]} />
              <Bar dataKey="errors4xx" name="4xx Errors" fill="#f59e0b" radius={[4,4,0,0]} />
              <Bar dataKey="errors5xx" name="5xx Errors" fill="#ef4444" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>All APIs</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead><tr><th>API Name</th><th>Stages</th><th>Requests (24h)</th><th>4xx Errors</th><th>5xx Errors</th><th>Avg Latency</th><th>Created</th></tr></thead>
            <tbody>
              {data?.apis?.map((a: any) => (
                <tr key={a.id}>
                  <td>
                    <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: 13 }}>{a.name}</div>
                    {a.description && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{a.description}</div>}
                  </td>
                  <td>{a.stages?.map((s: string) => <span key={s} style={{ fontSize: 10, background: 'var(--bg-secondary)', padding: '2px 6px', borderRadius: 4, marginRight: 4 }}>{s}</span>)}</td>
                  <td style={{ fontWeight: 600 }}>{fmt(a.requests)}</td>
                  <td style={{ color: a.errors4xx > 0 ? 'var(--yellow)' : 'var(--text-muted)', fontWeight: a.errors4xx > 0 ? 600 : 400 }}>{a.errors4xx}</td>
                  <td style={{ color: a.errors5xx > 0 ? 'var(--red)' : 'var(--text-muted)', fontWeight: a.errors5xx > 0 ? 600 : 400 }}>{a.errors5xx}</td>
                  <td>{a.latencyMs > 0 ? `${a.latencyMs}ms` : '—'}</td>
                  <td style={{ fontSize: 12 }}>{a.createdDate ? new Date(a.createdDate).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
              {(!data?.apis || data.apis.length === 0) && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No APIs found</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
