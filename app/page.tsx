'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Activity, Server, HardDrive, Zap, Bell,
  Shield, BarChart2, RefreshCw, ArrowRight, Check,
  Sun, Moon, ExternalLink
} from 'lucide-react'
import { useTheme } from '@/components/ThemeProvider'

const features = [
  { icon: <Activity size={22} />, color: 'var(--accent)', bg: 'var(--accent-subtle)', title: 'Real-Time Monitoring', desc: 'Live metrics from CloudWatch with configurable auto-refresh. See CPU, memory, invocations and storage as they happen.' },
  { icon: <Bell size={22} />, color: 'var(--red)', bg: 'var(--red-subtle)', title: 'Alarm Management', desc: 'All CloudWatch alarms in one view. Filter by state, identify critical issues instantly, and drill into thresholds.' },
  { icon: <Shield size={22} />, color: 'var(--blue)', bg: 'var(--blue-subtle)', title: 'Secure by Design', desc: 'Credentials encrypted at rest, per-user IAM isolation, read-only permission model. Your keys never leave your DB.' },
  { icon: <BarChart2 size={22} />, color: 'var(--purple)', bg: 'var(--purple-subtle)', title: 'Interactive Charts', desc: 'Area charts, bar charts, pie charts. Correlate metrics across services with beautiful interactive visualizations.' },
  { icon: <RefreshCw size={22} />, color: 'var(--yellow)', bg: 'var(--yellow-subtle)', title: 'Auto Refresh', desc: 'Configurable polling from 30 seconds to 5 minutes. Dashboard always shows the latest state without manual reload.' },
]

const services = [
  { icon: <Server size={18} />, name: 'Amazon EC2', desc: 'Instances, CPU, status' },
  { icon: <HardDrive size={18} />, name: 'Amazon S3', desc: 'Buckets, storage, objects' },
  { icon: <Zap size={18} />, name: 'AWS Lambda', desc: 'Functions, invocations, errors' },
  { icon: <Bell size={18} />, name: 'CloudWatch', desc: 'Metrics, alarms, logs' },
  { icon: <Shield size={18} />, name: 'Multi-Region', desc: 'All AWS regions supported' },
]

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 30)
    window.addEventListener('scroll', handler)
    return () => window.removeEventListener('scroll', handler)
  }, [])

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>

      {/* Navbar */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        padding: scrolled ? '10px 20px' : '20px 32px',
        transition: 'all 0.3s ease'
      }}>
        <div style={{
          maxWidth: '1160px', margin: '0 auto',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '8px 16px', borderRadius: '16px',
          background: scrolled ? 'var(--bg-card)' : 'rgba(255,255,255,0.05)',
          border: scrolled ? '1px solid var(--border)' : '1px solid transparent',
          boxShadow: scrolled ? 'var(--shadow-lg)' : 'none',
          backdropFilter: 'blur(12px)',
          transition: 'all 0.3s ease'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg, var(--accent), #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity size={17} color="white" />
            </div>
            <span style={{ fontWeight: 800, fontSize: 17, letterSpacing: '-0.02em' }}>Cloud Monitor</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {['Features', 'Services', 'How it Works'].map(item => (
              <a key={item} href={`#${item.toLowerCase().replace(/ /g, '-')}`} style={{ padding: '8px 12px', fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)', textDecoration: 'none' }}>{item}</a>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button onClick={toggleTheme} style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 8, padding: 7, cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex' }}>
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <Link href="/login" style={{ padding: '8px 16px', fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)', textDecoration: 'none' }}>Sign in</Link>
            <Link href="/register" className="btn-primary" style={{ padding: '9px 18px', fontSize: 14, textDecoration: 'none' }}>
              Get Started <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '120px 24px 80px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle, var(--border) 1px, transparent 1px)', backgroundSize: '40px 40px', opacity: 0.5, pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', width: 800, height: 800, borderRadius: '50%', background: 'radial-gradient(circle, rgba(29, 136, 61,0.12) 0%, transparent 65%)', top: '50%', left: '50%', transform: 'translate(-50%, -60%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 780, position: 'relative' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--accent-subtle)', border: '1px solid rgba(29, 136, 61,0.3)', borderRadius: 20, padding: '5px 14px', marginBottom: 28 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', animation: 'pulse-dot 2s infinite' }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)' }}>Live AWS Monitoring · No agents required</span>
          </div>
          <h1 style={{ fontSize: 'clamp(38px, 6vw, 66px)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.03em', margin: '0 0 24px' }}>
            Your AWS infrastructure,<br /><span className="gradient-text">finally unified.</span>
          </h1>
          <p style={{ fontSize: 'clamp(16px, 2vw, 19px)', color: 'var(--text-secondary)', lineHeight: 1.7, maxWidth: 580, margin: '0 auto 40px' }}>
            Cloud Monitor aggregates EC2, S3, Lambda, and alarms into a single intelligent dashboard. Real-time metrics, trend analysis, and anomaly detection.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/register" className="btn-primary" style={{ padding: '14px 28px', fontSize: 16, textDecoration: 'none', borderRadius: 12, boxShadow: '0 8px 24px rgba(29, 136, 61,0.35)' }}>
              Start for free <ArrowRight size={18} />
            </Link>
            <Link href="/login" className="btn-secondary" style={{ padding: '14px 28px', fontSize: 16, textDecoration: 'none', borderRadius: 12 }}>
              Sign in to dashboard
            </Link>
          </div>
          <div style={{ display: 'flex', gap: 24, justifyContent: 'center', marginTop: 40, flexWrap: 'wrap' }}>
            {['No credit card', 'Free to use', 'Read-only safe'].map(item => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)' }}>
                <Check size={14} color="var(--green)" />{item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section style={{ background: 'var(--bg-card)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '32px 24px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 24, textAlign: 'center' }}>
          {[{ val: '5+', label: 'AWS Services' }, { val: '< 60s', label: 'Setup Time' }, { val: '100%', label: 'Read-Only' }, { val: '∞', label: 'History' }, { val: '24/7', label: 'Real-Time' }].map(s => (
            <div key={s.label}>
              <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent)', letterSpacing: '-0.02em' }}>{s.val}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" style={{ padding: '96px 24px', maxWidth: 1160, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 12 }}>FEATURES</div>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 800, letterSpacing: '-0.02em', margin: '0 0 16px' }}>Everything you need to monitor AWS</h2>
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', maxWidth: 480, margin: '0 auto' }}>From raw metrics to intelligent insights — Cloud Monitor gives your team full visibility.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {features.map((f, i) => (
            <div key={i} className="card" style={{ padding: 24 }}>
              <div style={{ width: 46, height: 46, borderRadius: 12, background: f.bg, color: f.color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>{f.icon}</div>
              <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700 }}>{f.title}</h3>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section id="services" style={{ background: 'var(--bg-secondary)', padding: '80px 24px', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 1160, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 12 }}>INTEGRATIONS</div>
            <h2 style={{ fontSize: 'clamp(24px, 3.5vw, 40px)', fontWeight: 800, letterSpacing: '-0.02em', margin: '0 0 12px' }}>Connected AWS services</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
            {services.map((s, i) => (
              <div key={i} className="card" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--accent-subtle)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{s.icon}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" style={{ padding: '96px 24px', maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 12 }}>HOW IT WORKS</div>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 800, letterSpacing: '-0.02em', margin: '0 0 12px' }}>Up and running in 3 steps</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
          {[
            { num: '01', title: 'Create your account', desc: 'Sign up with email and password. No credit card. Takes 30 seconds.', cta: 'Register free', href: '/register' },
            { num: '02', title: 'Add AWS credentials', desc: 'Create a read-only IAM user in AWS Console and paste your keys. Our built-in guide walks you through every step.' },
            { num: '03', title: 'See your infrastructure', desc: 'Your dashboard populates with real-time data from all connected AWS services immediately.' },
          ].map((step, i) => (
            <div key={i} className="card" style={{ padding: 28, position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: -20, right: -10, fontSize: 80, fontWeight: 900, color: 'var(--accent)', opacity: 0.04, lineHeight: 1, pointerEvents: 'none' }}>{step.num}</div>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--accent)', marginBottom: 12 }}>STEP {step.num}</div>
              <h3 style={{ margin: '0 0 10px', fontSize: 20, fontWeight: 700 }}>{step.title}</h3>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65 }}>{step.desc}</p>
              {step.cta && <Link href={step.href!} className="btn-primary" style={{ marginTop: 20, display: 'inline-flex', textDecoration: 'none', fontSize: 13, padding: '8px 16px' }}>{step.cta} <ArrowRight size={14} /></Link>}
            </div>
          ))}
        </div>
      </section>

      {/* IAM Guide */}
      <section style={{ background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '80px 24px' }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 12 }}>SECURITY</div>
            <h2 style={{ fontSize: 'clamp(24px, 3.5vw, 38px)', fontWeight: 800, letterSpacing: '-0.02em', margin: '0 0 12px' }}>Create your AWS IAM credentials</h2>
            <p style={{ fontSize: 15, color: 'var(--text-secondary)', maxWidth: 480, margin: '0 auto' }}>Follow these steps to create a secure read-only IAM user for Cloud Monitor.</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { step: 1, title: 'Open AWS IAM Console', body: 'Navigate to console.aws.amazon.com, search for "IAM" and open the Identity and Access Management dashboard.' },
              { step: 2, title: 'Create a new IAM User', body: 'Click "Users" → "Add users". Set username to "cloud-monitor-monitor". Under Access type select "Programmatic access".' },
              { step: 3, title: 'Attach Read-Only Policies', body: 'Attach: CloudWatchReadOnlyAccess, AmazonEC2ReadOnlyAccess, AmazonS3ReadOnlyAccess, and AWSLambda_ReadOnlyAccess.' },
              { step: 4, title: 'Copy your credentials', body: 'After creation, copy the Access Key ID and Secret Access Key. The secret is shown only once — store it safely.' },
              { step: 5, title: 'Paste into Cloud Monitor Settings', body: 'Sign in to Cloud Monitor, click Settings in the navigation bar, paste your credentials, select your region and save.' },
            ].map(item => (
              <div key={item.step} className="card" style={{ padding: '18px 24px', display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--accent)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, flexShrink: 0, marginTop: 1 }}>{item.step}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{item.title}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{item.body}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 32 }}>
            <a href="https://console.aws.amazon.com/iam/home#/users" target="_blank" rel="noopener noreferrer" className="btn-secondary" style={{ textDecoration: 'none', fontSize: 14 }}>
              <ExternalLink size={15} /> Open AWS IAM Console
            </a>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '96px 24px', textAlign: 'center', maxWidth: 680, margin: '0 auto' }}>
        <div style={{ background: 'linear-gradient(135deg, var(--accent) 0%, #4ade80 100%)', borderRadius: 24, padding: '64px 40px', boxShadow: '0 24px 64px rgba(29, 136, 61,0.3)' }}>
          <h2 style={{ margin: '0 0 16px', fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 800, color: 'white', letterSpacing: '-0.02em' }}>Ready to get full visibility?</h2>
          <p style={{ margin: '0 0 32px', fontSize: 16, color: 'rgba(255,255,255,0.85)', lineHeight: 1.6 }}>Sign up in seconds. Connect your AWS account and see all your infrastructure in real time.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/register" style={{ background: 'white', color: 'var(--accent)', fontWeight: 700, fontSize: 15, padding: '14px 28px', borderRadius: 10, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}>
              Get Started Free <ArrowRight size={16} />
            </Link>
            <Link href="/login" style={{ background: 'rgba(255,255,255,0.15)', color: 'white', fontWeight: 600, fontSize: 15, padding: '14px 28px', borderRadius: 10, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, border: '1px solid rgba(255,255,255,0.3)' }}>
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '32px 24px' }}>
        <div style={{ maxWidth: 1160, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: 'linear-gradient(135deg, var(--accent), #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Activity size={15} color="white" />
            </div>
            <span style={{ fontWeight: 700, fontSize: 15 }}>Cloud Monitor</span>
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Honours Project in Cloud Computing</div>
          <div style={{ display: 'flex', gap: 20 }}>
            <Link href="/login" style={{ fontSize: 13, color: 'var(--text-muted)', textDecoration: 'none' }}>Sign In</Link>
            <Link href="/register" style={{ fontSize: 13, color: 'var(--text-muted)', textDecoration: 'none' }}>Register</Link>
            <Link href="/dashboard" style={{ fontSize: 13, color: 'var(--text-muted)', textDecoration: 'none' }}>Dashboard</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
