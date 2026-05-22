'use client'
import { useState, useEffect } from 'react'
import { Layers, Activity, Server } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'

function StatusBadge({ state }: { state: string }) {
  const color = state === 'ACTIVE' || state === 'active' ? 'var(--green)' : state === 'INACTIVE' ? 'var(--red)' : 'var(--yellow)'
  return <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: color + '22', color }}>{state}</span>
}

export default function ECSPage() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/ecs').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  return (
    <div>
      <PageHeader title="ECS Containers" subtitle="Amazon Elastic Container Service" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="Clusters" value={data?.summary?.clusters ?? '—'} icon={<Layers size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Services" value={data?.summary?.services ?? '—'} icon={<Server size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
        <StatCard title="Running Tasks" value={data?.summary?.runningTasks ?? '—'} icon={<Activity size={20} />} iconColor="var(--green)" iconBg="var(--green-subtle)" loading={loading} />
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>Clusters</div>
        <table className="data-table">
          <thead><tr><th>Cluster</th><th>Status</th><th>Running Tasks</th><th>Pending</th><th>Services</th><th>Container Instances</th></tr></thead>
          <tbody>
            {data?.clusters?.map((c: any) => (
              <tr key={c.arn}>
                <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{c.name}</td>
                <td><StatusBadge state={c.status || 'ACTIVE'} /></td>
                <td>{c.runningTasks ?? '—'}</td>
                <td>{c.pendingTasks ?? '—'}</td>
                <td>{c.activeServices ?? '—'}</td>
                <td>{c.registeredInstances ?? '—'}</td>
              </tr>
            ))}
            {(!data?.clusters || data.clusters.length === 0) && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No ECS clusters found</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>Services</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead><tr><th>Service</th><th>Cluster</th><th>Status</th><th>Desired</th><th>Running</th><th>Pending</th><th>Launch Type</th><th>Task Definition</th></tr></thead>
            <tbody>
              {data?.services?.map((s: any, i: number) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: 13 }}>{s.name}</td>
                  <td style={{ fontSize: 12 }}>{s.cluster}</td>
                  <td><StatusBadge state={s.status} /></td>
                  <td>{s.desiredCount}</td>
                  <td style={{ color: s.runningCount === s.desiredCount ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>{s.runningCount}</td>
                  <td>{s.pendingCount}</td>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 11 }}>{s.launchType}</span></td>
                  <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{s.taskDefinition}</td>
                </tr>
              ))}
              {(!data?.services || data.services.length === 0) && <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No ECS services found</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
