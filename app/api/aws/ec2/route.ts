import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getEC2Client } from '@/lib/aws-clients'
import { DescribeInstancesCommand, DescribeInstanceStatusCommand } from '@aws-sdk/client-ec2'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const ec2 = getEC2Client(user.awsSettings)

  try {
    const [instancesResult, statusResult] = await Promise.all([
      ec2.send(new DescribeInstancesCommand({})),
      ec2.send(new DescribeInstanceStatusCommand({ IncludeAllInstances: true })),
    ])

    const statusMap = new Map(
      statusResult.InstanceStatuses?.map(s => [s.InstanceId, s]) || []
    )

    const instances = instancesResult.Reservations?.flatMap(r =>
      r.Instances?.map(i => ({
        instanceId: i.InstanceId,
        instanceType: i.InstanceType,
        state: i.State?.Name,
        publicIp: i.PublicIpAddress,
        privateIp: i.PrivateIpAddress,
        launchTime: i.LaunchTime?.toISOString(),
        name: i.Tags?.find(t => t.Key === 'Name')?.Value,
        availabilityZone: i.Placement?.AvailabilityZone,
        platform: i.Platform || 'linux',
        imageId: i.ImageId,
        systemStatus: statusMap.get(i.InstanceId!)?.SystemStatus?.Status,
        instanceStatus: statusMap.get(i.InstanceId!)?.InstanceStatus?.Status,
      })) || []
    ) || []

    const summary = {
      total: instances.length,
      running: instances.filter(i => i.state === 'running').length,
      stopped: instances.filter(i => i.state === 'stopped').length,
      pending: instances.filter(i => i.state === 'pending').length,
      terminated: instances.filter(i => i.state === 'terminated').length,
    }

    return NextResponse.json({ instances, summary })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
