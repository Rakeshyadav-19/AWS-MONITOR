import { CloudWatchClient } from '@aws-sdk/client-cloudwatch'
import { EC2Client } from '@aws-sdk/client-ec2'
import { S3Client } from '@aws-sdk/client-s3'
import { LambdaClient } from '@aws-sdk/client-lambda'
import { RDSClient } from '@aws-sdk/client-rds'
import { APIGatewayClient } from '@aws-sdk/client-api-gateway'
import { ECSClient } from '@aws-sdk/client-ecs'
import { SNSClient } from '@aws-sdk/client-sns'
import { SQSClient } from '@aws-sdk/client-sqs'
import { CloudFrontClient } from '@aws-sdk/client-cloudfront'
import { IAMClient } from '@aws-sdk/client-iam'
import { Route53Client } from '@aws-sdk/client-route-53'
import { ElasticLoadBalancingV2Client } from '@aws-sdk/client-elastic-load-balancing-v2'
import { HealthClient } from '@aws-sdk/client-health'

export interface AWSCredentials {
  accessKeyId: string
  secretAccessKey: string
  region: string
}

function creds(c: AWSCredentials) {
  return { credentials: { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey } }
}

export const getCloudWatchClient = (c: AWSCredentials) => new CloudWatchClient({ region: c.region, ...creds(c) })
export const getEC2Client = (c: AWSCredentials) => new EC2Client({ region: c.region, ...creds(c) })
export const getS3Client = (c: AWSCredentials) => new S3Client({ region: c.region, ...creds(c) })
export const getLambdaClient = (c: AWSCredentials) => new LambdaClient({ region: c.region, ...creds(c) })
export const getRDSClient = (c: AWSCredentials) => new RDSClient({ region: c.region, ...creds(c) })
export const getAPIGatewayClient = (c: AWSCredentials) => new APIGatewayClient({ region: c.region, ...creds(c) })
export const getECSClient = (c: AWSCredentials) => new ECSClient({ region: c.region, ...creds(c) })
export const getSNSClient = (c: AWSCredentials) => new SNSClient({ region: c.region, ...creds(c) })
export const getSQSClient = (c: AWSCredentials) => new SQSClient({ region: c.region, ...creds(c) })
export const getCloudFrontClient = (c: AWSCredentials) => new CloudFrontClient({ region: 'us-east-1', ...creds(c) })
export const getIAMClient = (c: AWSCredentials) => new IAMClient({ region: 'us-east-1', ...creds(c) })
export const getRoute53Client = (c: AWSCredentials) => new Route53Client({ region: 'us-east-1', ...creds(c) })
export const getELBClient = (c: AWSCredentials) => new ElasticLoadBalancingV2Client({ region: c.region, ...creds(c) })
export const getHealthClient = (c: AWSCredentials) => new HealthClient({ region: 'us-east-1', ...creds(c) })
