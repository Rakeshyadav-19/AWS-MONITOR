import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getRDSClient, getCloudWatchClient } from '@/lib/aws-clients'
import { DescribeDBInstancesCommand, DescribeDBClustersCommand } from '@aws-sdk/client-rds'
import { GetMetricStatisticsCommand } from '@aws-sdk/client-cloudwatch'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const rds = getRDSClient(user.awsSettings)
  const cw = getCloudWatchClient(user.awsSettings)
  const end = new Date()
  const start = new Date(end.getTime() - 24 * 3600 * 1000)

  try {
    const [instancesRes, clustersRes] = await Promise.allSettled([
      rds.send(new DescribeDBInstancesCommand({})),
      rds.send(new DescribeDBClustersCommand({})),
    ])

    const instances = instancesRes.status === 'fulfilled'
      ? instancesRes.value.DBInstances || [] : []
    const clusters = clustersRes.status === 'fulfilled'
      ? clustersRes.value.DBClusters || [] : []

    const instancesWithMetrics = await Promise.allSettled(
      instances.slice(0, 10).map(async (db) => {
        let cpuAvg = 0, connections = 0, freeStorage = 0
        try {
          const [cpu, conn, storage] = await Promise.allSettled([
            cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/RDS', MetricName: 'CPUUtilization', Dimensions: [{ Name: 'DBInstanceIdentifier', Value: db.DBInstanceIdentifier! }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Average'] })),
            cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/RDS', MetricName: 'DatabaseConnections', Dimensions: [{ Name: 'DBInstanceIdentifier', Value: db.DBInstanceIdentifier! }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Average'] })),
            cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/RDS', MetricName: 'FreeStorageSpace', Dimensions: [{ Name: 'DBInstanceIdentifier', Value: db.DBInstanceIdentifier! }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Average'] })),
          ])
          if (cpu.status === 'fulfilled') cpuAvg = cpu.value.Datapoints?.[0]?.Average || 0
          if (conn.status === 'fulfilled') connections = conn.value.Datapoints?.[0]?.Average || 0
          if (storage.status === 'fulfilled') freeStorage = storage.value.Datapoints?.[0]?.Average || 0
        } catch {}
        return {
          id: db.DBInstanceIdentifier,
          engine: db.Engine,
          engineVersion: db.EngineVersion,
          instanceClass: db.DBInstanceClass,
          status: db.DBInstanceStatus,
          endpoint: db.Endpoint?.Address,
          port: db.Endpoint?.Port,
          multiAZ: db.MultiAZ,
          storageGB: db.AllocatedStorage,
          cpuAvg: cpuAvg.toFixed(1),
          connections: Math.round(connections),
          freeStorageGB: (freeStorage / 1e9).toFixed(2),
        }
      })
    )

    const dbList = instancesWithMetrics.filter(r => r.status === 'fulfilled').map(r => (r as any).value)
    return NextResponse.json({
      instances: dbList,
      clusters: clusters.map(c => ({ id: c.DBClusterIdentifier, engine: c.Engine, status: c.Status, members: c.DBClusterMembers?.length || 0 })),
      summary: { total: instances.length, available: instances.filter(i => i.DBInstanceStatus === 'available').length, clusters: clusters.length },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
