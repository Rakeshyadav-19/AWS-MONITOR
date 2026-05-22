import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getELBClient, getCloudWatchClient } from '@/lib/aws-clients'
import { DescribeLoadBalancersCommand, DescribeTargetGroupsCommand, DescribeTargetHealthCommand } from '@aws-sdk/client-elastic-load-balancing-v2'
import { GetMetricStatisticsCommand } from '@aws-sdk/client-cloudwatch'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const elb = getELBClient(user.awsSettings)
  const cw = getCloudWatchClient(user.awsSettings)
  const end = new Date(); const start = new Date(end.getTime() - 24 * 3600 * 1000)

  try {
    const lbRes = await elb.send(new DescribeLoadBalancersCommand({}))
    const lbs = lbRes.LoadBalancers || []

    const lbsWithMetrics = await Promise.allSettled(lbs.slice(0, 10).map(async (lb) => {
      let requestCount = 0, latency = 0, unhealthyHosts = 0
      const lbName = lb.LoadBalancerArn?.split('/').slice(-3).join('/')
      try {
        const [req, lat] = await Promise.allSettled([
          cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/ApplicationELB', MetricName: 'RequestCount', Dimensions: [{ Name: 'LoadBalancer', Value: lbName! }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Sum'] })),
          cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/ApplicationELB', MetricName: 'TargetResponseTime', Dimensions: [{ Name: 'LoadBalancer', Value: lbName! }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Average'] })),
        ])
        if (req.status === 'fulfilled') requestCount = req.value.Datapoints?.reduce((s, d) => s + (d.Sum || 0), 0) || 0
        if (lat.status === 'fulfilled') latency = lat.value.Datapoints?.[0]?.Average || 0
      } catch {}
      return {
        arn: lb.LoadBalancerArn, name: lb.LoadBalancerName, type: lb.Type, scheme: lb.Scheme,
        state: lb.State?.Code, dnsName: lb.DNSName, vpcId: lb.VpcId,
        availabilityZones: lb.AvailabilityZones?.map(az => az.ZoneName) || [],
        createdTime: lb.CreatedTime?.toISOString(),
        requestCount: Math.round(requestCount), latencyMs: (latency * 1000).toFixed(0),
      }
    }))

    const tgRes = await elb.send(new DescribeTargetGroupsCommand({}))
    const tgs = tgRes.TargetGroups || []
    const tgsWithHealth = await Promise.allSettled(tgs.slice(0, 20).map(async (tg) => {
      let healthyCount = 0, unhealthyCount = 0
      try {
        const health = await elb.send(new DescribeTargetHealthCommand({ TargetGroupArn: tg.TargetGroupArn! }))
        healthyCount = health.TargetHealthDescriptions?.filter(t => t.TargetHealth?.State === 'healthy').length || 0
        unhealthyCount = health.TargetHealthDescriptions?.filter(t => t.TargetHealth?.State === 'unhealthy').length || 0
      } catch {}
      return { arn: tg.TargetGroupArn, name: tg.TargetGroupName, protocol: tg.Protocol, port: tg.Port, healthyCount, unhealthyCount }
    }))

    const result = lbsWithMetrics.filter(r => r.status === 'fulfilled').map(r => (r as any).value)
    const tgResult = tgsWithHealth.filter(r => r.status === 'fulfilled').map(r => (r as any).value)
    return NextResponse.json({
      loadBalancers: result, targetGroups: tgResult,
      summary: { total: lbs.length, active: result.filter((l: any) => l.state === 'active').length, targetGroups: tgs.length },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
