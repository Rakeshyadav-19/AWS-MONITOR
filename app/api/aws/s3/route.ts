import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getS3Client, getCloudWatchClient } from '@/lib/aws-clients'
import { ListBucketsCommand, GetBucketLocationCommand } from '@aws-sdk/client-s3'
import { GetMetricStatisticsCommand } from '@aws-sdk/client-cloudwatch'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const s3 = getS3Client(user.awsSettings)
  const cw = getCloudWatchClient(user.awsSettings)

  try {
    const bucketsResult = await s3.send(new ListBucketsCommand({}))
    const buckets = bucketsResult.Buckets || []

    const endTime = new Date()
    const startTime = new Date(endTime.getTime() - 2 * 24 * 60 * 60 * 1000)

    const bucketsWithMetrics = await Promise.allSettled(
      buckets.slice(0, 20).map(async (bucket) => {
        let location = user.awsSettings!.region
        try {
          const locResult = await s3.send(new GetBucketLocationCommand({ Bucket: bucket.Name! }))
          location = locResult.LocationConstraint || 'us-east-1'
        } catch {}

        let sizeBytes = 0
        let objectCount = 0
        try {
          const [sizeResult, countResult] = await Promise.allSettled([
            cw.send(new GetMetricStatisticsCommand({
              Namespace: 'AWS/S3',
              MetricName: 'BucketSizeBytes',
              Dimensions: [
                { Name: 'BucketName', Value: bucket.Name! },
                { Name: 'StorageType', Value: 'StandardStorage' },
              ],
              StartTime: startTime,
              EndTime: endTime,
              Period: 86400,
              Statistics: ['Average'],
            })),
            cw.send(new GetMetricStatisticsCommand({
              Namespace: 'AWS/S3',
              MetricName: 'NumberOfObjects',
              Dimensions: [
                { Name: 'BucketName', Value: bucket.Name! },
                { Name: 'StorageType', Value: 'AllStorageTypes' },
              ],
              StartTime: startTime,
              EndTime: endTime,
              Period: 86400,
              Statistics: ['Average'],
            })),
          ])
          if (sizeResult.status === 'fulfilled') {
            sizeBytes = sizeResult.value.Datapoints?.[0]?.Average || 0
          }
          if (countResult.status === 'fulfilled') {
            objectCount = countResult.value.Datapoints?.[0]?.Average || 0
          }
        } catch {}

        return {
          name: bucket.Name,
          creationDate: bucket.CreationDate?.toISOString(),
          region: location,
          sizeBytes,
          objectCount,
        }
      })
    )

    const result = bucketsWithMetrics
      .filter(r => r.status === 'fulfilled')
      .map(r => (r as PromiseFulfilledResult<any>).value)

    const summary = {
      totalBuckets: buckets.length,
      totalSizeBytes: result.reduce((acc, b) => acc + (b.sizeBytes || 0), 0),
      totalObjects: result.reduce((acc, b) => acc + (b.objectCount || 0), 0),
    }

    return NextResponse.json({ buckets: result, summary })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
