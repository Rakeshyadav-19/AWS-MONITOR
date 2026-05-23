'use client'
import { useState, useEffect, useCallback } from 'react'
import { Server, HardDrive, Zap, Bell, Database, Layers, MessageSquare, AlertTriangle, Download } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import StatCard from '@/components/dashboard/StatCard'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { exportToPDF } from '@/lib/export'

const COLORS = ['#1d883d', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#84cc16']

export default function DashboardPage() {
  const { user } = useAuth()
  const [ec2, setEc2] = useState<any>(null)
  const [s3, setS3] = useState<any>(null)
  const [lambda, setLambda] = useState<any>(null)

  const [alarms, setAlarms] = useState<any>(null)
  const [rds, setRds] = useState<any>(null)
  const [ecs, setEcs] = useState<any>(null)
  const [queues, setQueues] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [exporting, setExporting] = useState(false)

  const fetchAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const results = await Promise.allSettled([
        fetch('/api/aws/ec2').then(r => r.json()),
        fetch('/api/aws/s3').then(r => r.json()),
        fetch('/api/aws/lambda').then(r => r.json()),
        fetch('/api/aws/cloudwatch?action=alarms').then(r => r.json()),
        fetch('/api/aws/rds').then(r => r.json()),
        fetch('/api/aws/ecs').then(r => r.json()),
        fetch('/api/aws/queues').then(r => r.json()),
      ])
      const [ec2R, s3R, lR, alarmR, rdsR, ecsR, qR] = results
      if (ec2R.status === 'fulfilled' && !ec2R.value.error) setEc2(ec2R.value)
      if (s3R.status === 'fulfilled' && !s3R.value.error) setS3(s3R.value)
      if (lR.status === 'fulfilled' && !lR.value.error) setLambda(lR.value)
      if (alarmR.status === 'fulfilled' && !alarmR.value.error) setAlarms(alarmR.value)
      if (rdsR.status === 'fulfilled' && !rdsR.value.error) setRds(rdsR.value)
      if (ecsR.status === 'fulfilled' && !ecsR.value.error) setEcs(ecsR.value)
      if (qR.status === 'fulfilled' && !qR.value.error) setQueues(qR.value)
    } finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => { if (user?.hasAwsSettings) fetchAll(); else setLoading(false) }, [user, fetchAll])

  const criticalAlarms = alarms?.alarms?.filter((a: any) => a.stateValue === 'ALARM').length || 0
  const formatBytes = (b: number) => b > 1e12 ? `${(b / 1e12).toFixed(1)}TB` : b > 1e9 ? `${(b / 1e9).toFixed(1)}GB` : `${(b / 1e6).toFixed(0)}MB`

  const handleExportPDF = async () => {
    setExporting(true)
    await exportToPDF('Infrastructure Overview', [
      { heading: 'EC2 Instances', data: ec2?.instances || [], columns: ['instanceId', 'name', 'instanceType', 'state', 'publicIp', 'privateIp'] },
      { heading: 'S3 Buckets', data: s3?.buckets || [], columns: ['name', 'region', 'sizeBytes', 'objectCount'] },
      { heading: 'Lambda Functions', data: lambda?.functions || [], columns: ['functionName', 'runtime', 'memory', 'timeout'] },
      { heading: 'CloudWatch Alarms', data: alarms?.alarms || [], columns: ['alarmName', 'stateValue', 'metricName', 'namespace'] },
    ], 'cloud-monitor-overview')
    setExporting(false)
  }

  return (
    <div>
      <PageHeader title="Overview" subtitle={`Last updated: ${new Date().toLocaleTimeString()}`} onRefresh={() => fetchAll(true)} refreshing={refreshing}>
        <button className="btn-secondary" onClick={handleExportPDF} disabled={exporting} style={{ fontSize: 13 }}>
          <Download size={14} /> {exporting ? 'Exporting...' : 'Export PDF'}
        </button>
      </PageHeader>
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(185px,1fr))', gap: 14, marginBottom: 28 }}>
        <StatCard title="EC2 Instances" value={ec2?.summary?.total ?? '—'} subtitle={`${ec2?.summary?.running ?? 0} running`} icon={<Server size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="RDS Databases" value={rds?.summary?.total ?? '—'} subtitle={`${rds?.summary?.available ?? 0} available`} icon={<Database size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
        <StatCard title="ECS Services" value={ecs?.summary?.services ?? '—'} subtitle={`${ecs?.summary?.runningTasks ?? 0} tasks`} icon={<Layers size={20} />} iconColor="var(--accent)" iconBg="var(--accent-subtle)" loading={loading} />
        <StatCard title="Lambda" value={lambda?.summary?.total ?? '—'} icon={<Zap size={20} />} iconColor="var(--yellow)" iconBg="var(--yellow-subtle)" loading={loading} />
        <StatCard title="S3 Buckets" value={s3?.summary?.totalBuckets ?? '—'} subtitle={s3 ? formatBytes(s3.summary.totalSizeBytes) : undefined} icon={<HardDrive size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="SQS Messages" value={queues?.summary?.totalMessages ?? '—'} subtitle={`${queues?.summary?.totalQueues ?? 0} queues`} icon={<MessageSquare size={20} />} iconColor="var(--green)" iconBg="var(--green-subtle)" loading={loading} />
        <StatCard title="Alarms" value={alarms?.alarms?.length ?? '—'} subtitle={`${criticalAlarms} in ALARM`} icon={<Bell size={20} />} iconColor={criticalAlarms > 0 ? 'var(--red)' : 'var(--green)'} iconBg={criticalAlarms > 0 ? 'var(--red-subtle)' : 'var(--green-subtle)'} loading={loading} />
      </div>



      {/* Charts row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 600 }}>EC2 Instances</h3>
          {ec2?.instances?.length > 0 ? (
            <table className="data-table">
              <thead><tr><th>Name</th><th>Type</th><th>State</th></tr></thead>
              <tbody>
                {ec2.instances.slice(0, 6).map((i: any) => (
                  <tr key={i.instanceId}>
                    <td><div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: 12 }}>{i.name || i.instanceId}</div><div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--text-muted)' }}>{i.instanceId}</div></td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{i.instanceType}</td>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span className={`status-dot ${i.state}`} /><span style={{ fontSize: 11 }}>{i.state}</span></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <EmptyState icon={<Server size={28} />} label="No EC2 instances" />}
        </div>

        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 600 }}>CloudWatch Alarms</h3>
          {alarms?.alarms?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {alarms.alarms.slice(0, 6).map((alarm: any, i: number) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 7, background: alarm.stateValue === 'ALARM' ? 'var(--red-subtle)' : alarm.stateValue === 'OK' ? 'var(--green-subtle)' : 'var(--bg-secondary)' }}>
                  <div style={{ width: 7, height: 7, borderRadius: '50%', flexShrink: 0, background: alarm.stateValue === 'ALARM' ? 'var(--red)' : alarm.stateValue === 'OK' ? 'var(--green)' : 'var(--yellow)' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{alarm.alarmName}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{alarm.metricName}</div>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 7px', borderRadius: 8, background: alarm.stateValue === 'ALARM' ? 'var(--red)' : alarm.stateValue === 'OK' ? 'var(--green)' : 'var(--yellow)', color: 'white', flexShrink: 0 }}>{alarm.stateValue}</span>
                </div>
              ))}
            </div>
          ) : <EmptyState icon={<Bell size={28} />} label="No alarms configured" />}
        </div>
      </div>
    </div>
  )
}

function EmptyChart() {
  return <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No data available</div>
}
function EmptyState({ icon, label }: { icon: React.ReactNode; label: string }) {
  return <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)' }}><div style={{ opacity: 0.2, marginBottom: 8 }}>{icon}</div><div style={{ fontSize: 13 }}>{label}</div></div>
}
