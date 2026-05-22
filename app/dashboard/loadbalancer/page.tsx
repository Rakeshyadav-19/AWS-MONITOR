'use client'
import { useState, useEffect } from 'react'
import { Scale, Activity, Target } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'

function StatusBadge({ state }: { state: string }) {
  const color = state === 'active' ? 'var(--green)' : state === 'failed' ? 'var(--red)' : 'var(--yellow)'
  return <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: color + '22', color }}>{state}</span>
}

export default function LoadBalancerPage() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/elb').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  const fmt = (n: number) => n > 1e6 ? `${(n/1e6).toFixed(1)}M` : n > 1e3 ? `${(n/1e3).toFixed(1)}K` : String(n)

  return (
    <div>
      <PageHeader title="Load Balancers" subtitle="Elastic Load Balancing (ALB/NLB)" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="Load Balancers" value={data?.summary?.total ?? '—'} icon={<Scale size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Active" value={data?.summary?.active ?? '—'} icon={<Activity size={20} />} iconColor="var(--green)" iconBg="var(--green-subtle)" loading={loading} />
        <StatCard title="Target Groups" value={data?.summary?.targetGroups ?? '—'} icon={<Target size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>Load Balancers</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead><tr><th>Name</th><th>Type</th><th>Scheme</th><th>State</th><th>DNS</th><th>Requests (24h)</th><th>Latency (ms)</th><th>AZs</th></tr></thead>
            <tbody>
              {data?.loadBalancers?.map((lb: any) => (
                <tr key={lb.arn}>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: 13 }}>{lb.name}</td>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 11, textTransform: 'uppercase' }}>{lb.type}</span></td>
                  <td><span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: lb.scheme === 'internet-facing' ? 'var(--blue-subtle)' : 'var(--purple-subtle)', color: lb.scheme === 'internet-facing' ? 'var(--blue)' : 'var(--purple)' }}>{lb.scheme}</span></td>
                  <td><StatusBadge state={lb.state} /></td>
                  <td style={{ fontFamily: 'monospace', fontSize: 10, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lb.dnsName}</td>
                  <td style={{ fontWeight: 600 }}>{fmt(lb.requestCount)}</td>
                  <td>{lb.latencyMs > 0 ? `${lb.latencyMs}ms` : '—'}</td>
                  <td style={{ fontSize: 11 }}>{lb.availabilityZones?.join(', ')}</td>
                </tr>
              ))}
              {(!data?.loadBalancers || data.loadBalancers.length === 0) && <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No load balancers found</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>Target Groups</div>
        <table className="data-table">
          <thead><tr><th>Name</th><th>Protocol</th><th>Port</th><th>Healthy Targets</th><th>Unhealthy Targets</th></tr></thead>
          <tbody>
            {data?.targetGroups?.map((tg: any, i: number) => (
              <tr key={i}>
                <td style={{ fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: 12 }}>{tg.name}</td>
                <td>{tg.protocol}</td>
                <td>{tg.port}</td>
                <td style={{ color: tg.healthyCount > 0 ? 'var(--green)' : 'var(--text-muted)', fontWeight: 600 }}>{tg.healthyCount}</td>
                <td style={{ color: tg.unhealthyCount > 0 ? 'var(--red)' : 'var(--text-muted)', fontWeight: 600 }}>{tg.unhealthyCount}</td>
              </tr>
            ))}
            {(!data?.targetGroups || data.targetGroups.length === 0) && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No target groups found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
