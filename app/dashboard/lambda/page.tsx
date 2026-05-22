'use client'
import { useState, useEffect } from 'react'
import { Zap, Clock, MemoryStick } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'

export default function LambdaPage() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [metrics, setMetrics] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const [lambdaRes, metricsRes] = await Promise.allSettled([
        fetch('/api/aws/lambda').then(r => r.json()),
        fetch('/api/aws/cloudwatch?action=lambda-invocations').then(r => r.json()),
      ])
      if (lambdaRes.status === 'fulfilled' && !lambdaRes.value.error) setData(lambdaRes.value)
      if (metricsRes.status === 'fulfilled' && !metricsRes.value.error) setMetrics(metricsRes.value)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  const invChart = metrics?.invocations?.map((d: any) => ({
    time: new Date(d.timestamp).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
    invocations: d.value,
    errors: metrics.errors?.find((e: any) => e.timestamp === d.timestamp)?.value || 0,
  })) || []

  const runtimeData = data?.functions ? (() => {
    const map = new Map<string, number>()
    data.functions.forEach((f: any) => map.set(f.runtime || 'unknown', (map.get(f.runtime || 'unknown') || 0) + 1))
    return Array.from(map.entries()).map(([runtime, count]) => ({ runtime: runtime.replace('nodejs', 'Node ').replace('python', 'Python ').replace('java', 'Java '), count }))
  })() : []

  return (
    <div>
      <PageHeader title="Lambda Functions" subtitle="AWS Serverless Compute" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="Total Functions" value={data?.summary?.total ?? '—'} icon={<Zap size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
        <StatCard title="Total Memory" value={data?.summary ? `${data.summary.totalMemory.toLocaleString()} MB` : '—'} icon={<MemoryStick size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Runtimes" value={data?.summary?.runtimes?.length ?? '—'} subtitle={data?.summary?.runtimes?.slice(0,3).join(', ')} icon={<Clock size={20} />} iconColor="var(--yellow)" iconBg="var(--yellow-subtle)" loading={loading} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 20 }}>
        {invChart.length > 0 && (
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600 }}>Invocations & Errors — 24h</h3>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={invChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="invocations" stroke="#8b5cf6" strokeWidth={2} fill="#8b5cf615" />
                <Area type="monotone" dataKey="errors" stroke="#ef4444" strokeWidth={2} fill="#ef444415" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
        {runtimeData.length > 0 && (
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600 }}>By Runtime</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={runtimeData} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis type="category" dataKey="runtime" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} width={80} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>All Functions</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Function Name</th>
                <th>Runtime</th>
                <th>Memory</th>
                <th>Timeout</th>
                <th>Code Size</th>
                <th>Last Modified</th>
              </tr>
            </thead>
            <tbody>
              {data?.functions?.map((f: any) => (
                <tr key={f.functionName}>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{f.functionName}</span></td>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{f.runtime || '—'}</span></td>
                  <td>{f.memory ? `${f.memory} MB` : '—'}</td>
                  <td>{f.timeout ? `${f.timeout}s` : '—'}</td>
                  <td>{f.codeSize ? `${(f.codeSize / 1024).toFixed(1)} KB` : '—'}</td>
                  <td style={{ fontSize: 12 }}>{f.lastModified ? new Date(f.lastModified).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
              {(!data?.functions || data.functions.length === 0) && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No Lambda functions found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
