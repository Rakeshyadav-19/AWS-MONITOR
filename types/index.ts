export interface User {
  id: string
  name: string | null
  email: string
  image: string | null
  awsSettings?: AwsSettings | null
}

export interface AwsSettings {
  id: string
  accessKeyId: string
  secretAccessKey: string
  region: string
  refreshInterval: number
}

export interface MetricDataPoint {
  timestamp: string
  value: number
  unit?: string
}

export interface EC2Instance {
  instanceId: string
  instanceType: string
  state: string
  publicIp?: string
  privateIp?: string
  launchTime?: string
  name?: string
}

export interface S3Bucket {
  name: string
  creationDate?: string
  sizeBytes?: number
  objectCount?: number
  region?: string
}

export interface LambdaFunction {
  functionName: string
  runtime?: string
  memory?: number
  timeout?: number
  lastModified?: string
  codeSize?: number
}

export interface CloudWatchAlarm {
  alarmName: string
  stateValue: string
  metricName: string
  namespace: string
  threshold?: number
  comparisonOperator?: string
}
