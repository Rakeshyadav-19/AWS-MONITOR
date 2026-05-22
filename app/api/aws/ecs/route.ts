import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getECSClient } from '@/lib/aws-clients'
import { ListClustersCommand, DescribeClustersCommand, ListServicesCommand, DescribeServicesCommand, ListTasksCommand } from '@aws-sdk/client-ecs'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const ecs = getECSClient(user.awsSettings)

  try {
    const clusterArns = (await ecs.send(new ListClustersCommand({}))).clusterArns || []
    if (clusterArns.length === 0) return NextResponse.json({ clusters: [], services: [], summary: { clusters: 0, services: 0, runningTasks: 0 } })

    const clustersDetail = await ecs.send(new DescribeClustersCommand({ clusters: clusterArns.slice(0, 10) }))
    const clusters = clustersDetail.clusters?.map(c => ({
      name: c.clusterName, arn: c.clusterArn, status: c.status,
      runningTasks: c.runningTasksCount, pendingTasks: c.pendingTasksCount,
      activeServices: c.activeServicesCount, registeredInstances: c.registeredContainerInstancesCount,
    })) || []

    const allServices: any[] = []
    for (const clusterArn of clusterArns.slice(0, 5)) {
      try {
        const clusterName = clusterArn.split('/').pop()!
        const svcArns = (await ecs.send(new ListServicesCommand({ cluster: clusterArn }))).serviceArns || []
        if (svcArns.length === 0) continue
        const svcDetail = await ecs.send(new DescribeServicesCommand({ cluster: clusterArn, services: svcArns.slice(0, 10) }))
        svcDetail.services?.forEach(s => allServices.push({
          name: s.serviceName, cluster: clusterName, status: s.status,
          desiredCount: s.desiredCount, runningCount: s.runningCount, pendingCount: s.pendingCount,
          launchType: s.launchType, taskDefinition: s.taskDefinition?.split('/').pop(),
          createdAt: s.createdAt?.toISOString(),
        }))
      } catch {}
    }

    return NextResponse.json({
      clusters, services: allServices,
      summary: { clusters: clusters.length, services: allServices.length, runningTasks: clusters.reduce((s, c) => s + (c.runningTasks || 0), 0) },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
