'use client'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import {
  Server, HardDrive, Zap, Bell, Settings, LogOut, 
  Activity, Sun, Moon, Database, Layers, Globe, 
  Shield, Users, Route, Scale, ChevronDown, ExternalLink,
  Webhook, MessageSquare, LayoutDashboard
} from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import { useTheme } from '@/components/ThemeProvider'
import SettingsModal from '@/components/SettingsModal'

const navGroups = [
  {
    label: 'Compute & App',
    items: [
      { href: '/dashboard/ec2', label: 'EC2 Instances', icon: Server },
      { href: '/dashboard/ecs', label: 'ECS Containers', icon: Layers },
      { href: '/dashboard/lambda', label: 'Lambda', icon: Zap },
      { href: '/dashboard/queues', label: 'SNS / SQS', icon: MessageSquare },
    ]
  },
  {
    label: 'Storage & DB',
    items: [
      { href: '/dashboard/s3', label: 'S3 Storage', icon: HardDrive },
      { href: '/dashboard/rds', label: 'RDS Database', icon: Database },
    ]
  },
  {
    label: 'Networking',
    items: [
      { href: '/dashboard/loadbalancer', label: 'Load Balancers', icon: Scale },
      { href: '/dashboard/cloudfront', label: 'CloudFront CDN', icon: Globe },
      { href: '/dashboard/apigateway', label: 'API Gateway', icon: Webhook },
      { href: '/dashboard/route53', label: 'Route 53 DNS', icon: Route },
      { href: '/dashboard/network', label: 'VPC & Network', icon: Shield },
    ]
  },
  {
    label: 'Security & Ops',
    items: [
      { href: '/dashboard/iam', label: 'IAM Permissions', icon: Users },
      { href: '/dashboard/alarms', label: 'CloudWatch', icon: Bell },
      { href: '/dashboard/health', label: 'AWS Health', icon: Activity },
    ]
  },
]

export default function Navbar() {
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [servicesOpen, setServicesOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  
  const servicesRef = useRef<HTMLDivElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (servicesRef.current && !servicesRef.current.contains(e.target as Node)) setServicesOpen(false)
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false)
    }
    window.addEventListener('mousedown', handleClickOutside)
    return () => window.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const initials = user?.name
    ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : user?.email?.slice(0, 2).toUpperCase() || 'U'

  return (
    <>
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: '16px 24px', pointerEvents: 'none' }}>
        <div style={{
          maxWidth: '1440px', margin: '0 auto', pointerEvents: 'auto',
          display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center',
          padding: '8px 16px', borderRadius: '16px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow)',
        }}>
          
          {/* Left: Brand */}
          <div className="flex justify-start">
            <Link href="/dashboard" className="flex items-center gap-3 text-[var(--text-primary)] hover:opacity-80 transition-opacity">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center shadow-sm">
                <Activity size={18} strokeWidth={2.5} color="white" />
              </div>
              <div>
                <span className="block text-[15px] font-bold tracking-tight leading-tight">Cloud Monitor</span>
                <span className="block text-[11px] font-medium text-[var(--text-muted)] tracking-wide">AWS Intelligence</span>
              </div>
            </Link>
          </div>

          {/* Center: Main Navigation */}
          <div className="flex justify-center">
            <nav className="hidden md:flex items-center gap-2">
              <Link 
                href="/dashboard" 
                className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-[13px] font-medium transition-colors ${pathname === '/dashboard' ? 'bg-[var(--accent-subtle)] text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]'}`}
              >
                <LayoutDashboard size={16} />
                Overview
              </Link>
              
              {/* Services Dropdown Trigger */}
              <div ref={servicesRef} className="relative">
                <button 
                  onClick={() => setServicesOpen(!servicesOpen)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-[13px] font-medium transition-colors ${servicesOpen ? 'bg-[var(--accent-subtle)] text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]'}`}
                >
                  <Server size={16} />
                  Services 
                  <ChevronDown size={14} className={`transition-transform duration-200 ${servicesOpen ? 'rotate-180 opacity-100' : 'opacity-60'}`} />
                </button>

                {/* Services Mega Dropdown */}
                <div className={`absolute left-1/2 -translate-x-1/2 top-[calc(100%+16px)] w-[800px] bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-lg transition-all duration-200 origin-top ${servicesOpen ? 'opacity-100 visible scale-100' : 'opacity-0 invisible scale-95'} z-50 overflow-hidden`}>
                  <div className="grid grid-cols-2 lg:grid-cols-4 p-6 gap-x-8 gap-y-8 text-left">
                    {navGroups.map(group => (
                      <div key={group.label} className="flex flex-col">
                        <div className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-4 border-b border-[var(--border-subtle)] pb-2">
                          {group.label}
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {group.items.map(item => {
                            const Icon = item.icon
                            const active = pathname === item.href
                            return (
                              <Link 
                                key={item.href} 
                                href={item.href} 
                                onClick={() => setServicesOpen(false)}
                                className={`flex items-center gap-3 px-3 py-2 -mx-3 rounded-lg text-[13px] font-medium transition-all group ${active ? 'bg-[var(--accent-subtle)] text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]'}`}
                              >
                                <div className={`p-1.5 rounded-md transition-colors ${active ? 'bg-white shadow-sm' : 'bg-transparent group-hover:bg-white group-hover:shadow-sm'}`}>
                                  <Icon size={14} className={`transition-colors ${active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] group-hover:text-[var(--accent)]'}`} />
                                </div>
                                <span>{item.label}</span>
                              </Link>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="px-6 py-4 bg-[var(--bg-secondary)] border-t border-[var(--border)] flex items-center justify-between">
                    <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] font-medium">
                      <div className="w-2 h-2 rounded-full bg-[var(--green)] shadow-[0_0_8px_var(--green)] animate-pulse" />
                      Connected to <span className="font-bold text-[var(--text-primary)]">us-east-1</span>
                    </div>
                    <a href="https://console.aws.amazon.com" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors">
                      Open AWS Console <ExternalLink size={13} />
                    </a>
                  </div>
                </div>
              </div>
            </nav>
          </div>

          {/* Right: Actions & User */}
          <div className="flex items-center justify-end gap-4">
            <div className="flex items-center gap-1 bg-[var(--bg-secondary)] p-1 rounded-lg border border-[var(--border-subtle)]">
              <button 
                onClick={toggleTheme} 
                className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:bg-white hover:text-[var(--text-primary)] hover:shadow-sm transition-all" 
                title="Toggle Theme"
              >
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              </button>
              <button 
                onClick={() => setSettingsOpen(true)} 
                className="relative w-8 h-8 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:bg-white hover:text-[var(--text-primary)] hover:shadow-sm transition-all" 
                title="Settings"
              >
                <Settings size={15} />
                {!user?.hasAwsSettings && <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[var(--red)] rounded-full shadow-[0_0_4px_var(--red)]" />}
              </button>
            </div>
            
            <div className="w-px h-6 bg-[var(--border)] mx-1" />

            <div ref={userMenuRef} className="relative">
              <button 
                className="flex items-center gap-2.5 p-1 pr-3 rounded-full border border-[var(--border)] hover:border-[var(--text-muted)] transition-colors bg-[var(--bg-card)] shadow-sm" 
                onClick={() => setUserMenuOpen(!userMenuOpen)}
              >
                <div className="w-7 h-7 rounded-full bg-[var(--accent)] flex items-center justify-center text-[10px] font-bold text-white tracking-wider">
                  {initials}
                </div>
                <span className="text-[13px] font-medium text-[var(--text-primary)] max-w-[100px] truncate hidden sm:block">
                  {user?.name || 'Authorized'}
                </span>
                <ChevronDown size={14} className="text-[var(--text-muted)]" />
              </button>

              <div className={`absolute right-0 top-[calc(100%+12px)] w-64 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-lg transition-all duration-200 origin-top-right ${userMenuOpen ? 'opacity-100 visible scale-100' : 'opacity-0 invisible scale-95'} z-50 overflow-hidden`}>
                <div className="px-5 py-4 bg-[var(--bg-secondary)] border-b border-[var(--border)]">
                  <div className="text-[14px] font-bold text-[var(--text-primary)] truncate mb-0.5">{user?.name || 'Authorized User'}</div>
                  <div className="text-[12px] font-medium text-[var(--text-muted)] truncate">{user?.email}</div>
                </div>
                <div className="p-2 flex flex-col gap-1">
                  <button 
                    onClick={() => { setSettingsOpen(true); setUserMenuOpen(false); }} 
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <Settings size={15} />
                    AWS Configuration
                  </button>
                  <Link 
                    href="/dashboard/iam" 
                    onClick={() => setUserMenuOpen(false)} 
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <Users size={15} />
                    IAM Permissions
                  </Link>
                </div>
                <div className="h-px bg-[var(--border)]" />
                <div className="p-2">
                  <button 
                    onClick={logout} 
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-bold text-[var(--red)] hover:bg-[var(--red-subtle)] transition-colors"
                  >
                    <LogOut size={15} />
                    Sign out
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </nav>

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </>
  )
}
