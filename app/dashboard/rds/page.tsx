'use client'
import { useState, useEffect } from 'react'
import { Database, Cpu, HardDrive, Users } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'

export default function RDSPage() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/rds').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  return (
    <div>
      <PageHeader title="RDS Databases" subtitle="Amazon Relational Database Service" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="DB Instances" value={data?.summary?.total ?? '—'} icon={<Database size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Available" value={data?.summary?.available ?? '—'} icon={<Database size={20} />} iconColor="var(--green)" iconBg="var(--green-subtle)" loading={loading} />
        <StatCard title="Clusters" value={data?.summary?.clusters ?? '—'} icon={<Database size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
      </div>

      {data?.clusters?.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>Aurora Clusters</div>
          <table className="data-table">
            <thead><tr><th>Cluster ID</th><th>Engine</th><th>Status</th><th>Members</th></tr></thead>
            <tbody>
              {data.clusters.map((c: any) => (
                <tr key={c.id}>
                  <td style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{c.id}</td>
                  <td>{c.engine}</td>
                  <td><StatusBadge state={c.status} /></td>
                  <td>{c.members}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>DB Instances</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr><th>Instance ID</th><th>Engine</th><th>Class</th><th>Status</th><th>Storage (GB)</th><th>CPU %</th><th>Connections</th><th>Free Storage</th><th>Multi-AZ</th></tr>
            </thead>
            <tbody>
              {data?.instances?.map((db: any) => (
                <tr key={db.id}>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>{db.id}</span></td>
                  <td><span style={{ fontSize: 12 }}>{db.engine} {db.engineVersion}</span></td>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 11 }}>{db.instanceClass}</span></td>
                  <td><StatusBadge state={db.status} /></td>
                  <td>{db.storageGB}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ flex: 1, maxWidth: 60, height: 4, background: 'var(--bg-secondary)', borderRadius: 2 }}>
                        <div style={{ width: `${Math.min(parseFloat(db.cpuAvg), 100)}%`, height: '100%', background: parseFloat(db.cpuAvg) > 80 ? 'var(--red)' : parseFloat(db.cpuAvg) > 50 ? 'var(--yellow)' : 'var(--green)', borderRadius: 2 }} />
                      </div>
                      <span style={{ fontSize: 12 }}>{db.cpuAvg}%</span>
                    </div>
                  </td>
                  <td>{db.connections}</td>
                  <td>{db.freeStorageGB} GB</td>
                  <td>{db.multiAZ ? '✓' : '—'}</td>
                </tr>
              ))}
              {(!data?.instances || data.instances.length === 0) && (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No RDS instances found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ state }: { state: string }) {
  const color = state === 'available' || state === 'active' ? 'var(--green)' : state === 'stopped' ? 'var(--red)' : 'var(--yellow)'
  return <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: color + '22', color }}>{state}</span>
}
