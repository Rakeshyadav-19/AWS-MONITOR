import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getCloudWatchClient } from '@/lib/aws-clients'
import { GetMetricStatisticsCommand, ListMetricsCommand, DescribeAlarmsCommand } from '@aws-sdk/client-cloudwatch'

export async function GET(req: NextRequest) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const { searchParams } = new URL(req.url)
  const action = searchParams.get('action') || 'alarms'
  const hours = parseInt(searchParams.get('hours') || '24')
  const period = parseInt(searchParams.get('period') || '3600')

  const cw = getCloudWatchClient(user.awsSettings)
  const endTime = new Date()
  const startTime = new Date(endTime.getTime() - hours * 60 * 60 * 1000)

  try {
    if (action === 'alarms') {
      const result = await cw.send(new DescribeAlarmsCommand({ MaxRecords: 100 }))
      return NextResponse.json({
        alarms: result.MetricAlarms?.map(a => ({
          alarmName: a.AlarmName, stateValue: a.StateValue,
          metricName: a.MetricName, namespace: a.Namespace,
          threshold: a.Threshold, comparisonOperator: a.ComparisonOperator,
        })) || [],
      })
    }

    if (action === 'ec2-cpu') {
      const instanceId = searchParams.get('instanceId')
      const result = await cw.send(new GetMetricStatisticsCommand({
        Namespace: 'AWS/EC2', MetricName: 'CPUUtilization',
        Dimensions: instanceId ? [{ Name: 'InstanceId', Value: instanceId }] : [],
        StartTime: startTime, EndTime: endTime, Period: period,
        Statistics: ['Average', 'Maximum'],
      }))
      const datapoints = result.Datapoints?.sort((a, b) =>
        (a.Timestamp?.getTime() || 0) - (b.Timestamp?.getTime() || 0)
      ).map(d => ({ timestamp: d.Timestamp?.toISOString(), average: d.Average, maximum: d.Maximum, unit: d.Unit })) || []
      return NextResponse.json({ datapoints })
    }

    if (action === 'lambda-invocations') {
      const functionName = searchParams.get('functionName')
      const dims = functionName ? [{ Name: 'FunctionName', Value: functionName }] : []
      const [invCmd, errCmd, durCmd] = await Promise.all([
        cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/Lambda', MetricName: 'Invocations', Dimensions: dims, StartTime: startTime, EndTime: endTime, Period: period, Statistics: ['Sum'] })),
        cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/Lambda', MetricName: 'Errors', Dimensions: dims, StartTime: startTime, EndTime: endTime, Period: period, Statistics: ['Sum'] })),
        cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/Lambda', MetricName: 'Duration', Dimensions: dims, StartTime: startTime, EndTime: endTime, Period: period, Statistics: ['Average'] })),
      ])
      return NextResponse.json({
        invocations: invCmd.Datapoints?.map(d => ({ timestamp: d.Timestamp?.toISOString(), value: d.Sum })) || [],
        errors: errCmd.Datapoints?.map(d => ({ timestamp: d.Timestamp?.toISOString(), value: d.Sum })) || [],
        duration: durCmd.Datapoints?.map(d => ({ timestamp: d.Timestamp?.toISOString(), value: d.Average })) || [],
      })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'AWS error' }, { status: 500 })
  }
}
