'use client'
import { useState, useEffect } from 'react'
import { HardDrive, Database, FileArchive } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const formatBytes = (bytes: number) => {
  if (!bytes) return '0 B'
  if (bytes > 1e12) return `${(bytes / 1e12).toFixed(2)} TB`
  if (bytes > 1e9) return `${(bytes / 1e9).toFixed(2)} GB`
  if (bytes > 1e6) return `${(bytes / 1e6).toFixed(2)} MB`
  return `${(bytes / 1e3).toFixed(2)} KB`
}

export default function S3Page() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/s3').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  const chartData = data?.buckets?.filter((b: any) => b.sizeBytes > 0).slice(0, 10).map((b: any) => ({
    name: b.name.length > 16 ? b.name.slice(0, 14) + '..' : b.name,
    sizeMB: (b.sizeBytes / 1e6).toFixed(0),
    objects: b.objectCount,
  })) || []

  return (
    <div>
      <PageHeader title="S3 Storage" subtitle="Amazon Simple Storage Service" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="Total Buckets" value={data?.summary?.totalBuckets ?? '—'} icon={<HardDrive size={20} />} iconColor="var(--yellow)" iconBg="var(--yellow-subtle)" loading={loading} />
        <StatCard title="Total Storage" value={data?.summary ? formatBytes(data.summary.totalSizeBytes) : '—'} icon={<Database size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Total Objects" value={data?.summary ? Math.round(data.summary.totalObjects).toLocaleString() : '—'} icon={<FileArchive size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
      </div>

      {chartData.length > 0 && (
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600 }}>Bucket Size (Top 10)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} tickFormatter={v => `${v} MB`} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} formatter={(v: any) => [`${v} MB`, 'Size']} />
              <Bar dataKey="sizeMB" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>All Buckets</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Bucket Name</th>
                <th>Region</th>
                <th>Size</th>
                <th>Objects</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {data?.buckets?.map((b: any) => (
                <tr key={b.name}>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{b.name}</span></td>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{b.region || '—'}</span></td>
                  <td>{formatBytes(b.sizeBytes)}</td>
                  <td>{b.objectCount ? Math.round(b.objectCount).toLocaleString() : '—'}</td>
                  <td style={{ fontSize: 12 }}>{b.creationDate ? new Date(b.creationDate).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
              {(!data?.buckets || data.buckets.length === 0) && (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No buckets found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
