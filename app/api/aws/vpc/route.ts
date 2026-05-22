import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getEC2Client } from '@/lib/aws-clients'
import { DescribeVpcsCommand, DescribeSubnetsCommand, DescribeSecurityGroupsCommand, DescribeInternetGatewaysCommand, DescribeNatGatewaysCommand } from '@aws-sdk/client-ec2'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const ec2 = getEC2Client(user.awsSettings)

  try {
    const [vpcsRes, subnetsRes, sgRes, igwRes, natRes] = await Promise.allSettled([
      ec2.send(new DescribeVpcsCommand({})),
      ec2.send(new DescribeSubnetsCommand({})),
      ec2.send(new DescribeSecurityGroupsCommand({})),
      ec2.send(new DescribeInternetGatewaysCommand({})),
      ec2.send(new DescribeNatGatewaysCommand({})),
    ])

    const vpcs = vpcsRes.status === 'fulfilled' ? vpcsRes.value.Vpcs?.map(v => ({
      id: v.VpcId, cidr: v.CidrBlock, isDefault: v.IsDefault, state: v.State,
      name: v.Tags?.find(t => t.Key === 'Name')?.Value || v.VpcId,
    })) || [] : []

    const subnets = subnetsRes.status === 'fulfilled' ? subnetsRes.value.Subnets?.map(s => ({
      id: s.SubnetId, vpcId: s.VpcId, cidr: s.CidrBlock, az: s.AvailabilityZone,
      availableIPs: s.AvailableIpAddressCount, public: s.MapPublicIpOnLaunch,
      name: s.Tags?.find(t => t.Key === 'Name')?.Value,
    })) || [] : []

    const securityGroups = sgRes.status === 'fulfilled' ? sgRes.value.SecurityGroups?.map(sg => ({
      id: sg.GroupId, name: sg.GroupName, description: sg.Description, vpcId: sg.VpcId,
      inboundRules: sg.IpPermissions?.length || 0, outboundRules: sg.IpPermissionsEgress?.length || 0,
      hasOpenIngress: sg.IpPermissions?.some(r => r.IpRanges?.some(ip => ip.CidrIp === '0.0.0.0/0')),
    })) || [] : []

    const igws = igwRes.status === 'fulfilled' ? igwRes.value.InternetGateways?.map(igw => ({
      id: igw.InternetGatewayId, attachedVpcId: igw.Attachments?.[0]?.VpcId, state: igw.Attachments?.[0]?.State,
    })) || [] : []

    const nats = natRes.status === 'fulfilled' ? natRes.value.NatGateways?.map(nat => ({
      id: nat.NatGatewayId, vpcId: nat.VpcId, subnetId: nat.SubnetId, state: nat.State,
      publicIp: nat.NatGatewayAddresses?.[0]?.PublicIp,
    })) || [] : []

    return NextResponse.json({
      vpcs, subnets, securityGroups, internetGateways: igws, natGateways: nats,
      summary: {
        vpcs: vpcs.length, subnets: subnets.length, securityGroups: securityGroups.length,
        internetGateways: igws.length, natGateways: nats.length,
        openSecurityGroups: securityGroups.filter(sg => sg.hasOpenIngress).length,
      },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
