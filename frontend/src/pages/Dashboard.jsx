import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { generateMockAnalysis } from '../utils/mockData.js'

/* ── Risk helpers ──────────────────────────────────────────────────────── */
const RISK = {
  LOW:      { color:'#059669', bg:'rgba(5,150,105,0.08)',  border:'rgba(5,150,105,0.25)'  },
  MEDIUM:   { color:'#D97706', bg:'rgba(217,119,6,0.08)', border:'rgba(217,119,6,0.25)'  },
  HIGH:     { color:'#DC2626', bg:'rgba(220,38,38,0.08)', border:'rgba(220,38,38,0.25)'  },
  CRITICAL: { color:'#7C3AED', bg:'rgba(124,58,237,0.09)',border:'rgba(124,58,237,0.3)'  },
}
const riskOf = r => RISK[r] || RISK.MEDIUM

/* ── Animated counter ──────────────────────────────────────────────────── */
function Counter({ value, suffix = '' }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const start = performance.now()
    const dur   = 1100
    const animate = now => {
      const p = Math.min((now - start) / dur, 1)
      const e = 1 - (1 - p) ** 3
      setN(Math.floor(e * (typeof value === 'number' ? value : 0)))
      if (p < 1) requestAnimationFrame(animate)
      else setN(typeof value === 'number' ? value : 0)
    }
    requestAnimationFrame(animate)
  }, [value])
  if (typeof value === 'string') return <>{value}</>
  return <>{n.toLocaleString()}{suffix}</>
}

/* ── Stat card ─────────────────────────────────────────────────────────── */
function StatCard({ icon, label, value, sub, accent, delay = 0 }) {
  return (
    <div style={{
      background:'#fff', border:'1px solid var(--border)',
      borderRadius:'var(--radius)', padding:'22px 20px',
      borderTop:`3px solid ${accent}`,
      boxShadow:'var(--shadow-sm)', animation:`fadeUp 0.5s ${delay}s ease both`,
    }}>
      <div style={{ fontSize:'1.5rem', marginBottom:10 }}>{icon}</div>
      <div style={{ fontFamily:'var(--font-display)', fontSize:'1.9rem',
        color: accent, lineHeight:1, marginBottom:4 }}>
        <Counter value={value}/>
      </div>
      <div style={{ fontFamily:'var(--font-mono)', fontSize:'0.65rem',
        color:'var(--ink-3)', letterSpacing:'1px', textTransform:'uppercase', marginBottom: sub?4:0 }}>
        {label}
      </div>
      {sub && <div style={{ fontFamily:'var(--font-mono)', fontSize:'0.65rem', color: accent }}>{sub}</div>}
    </div>
  )
}

/* ── Risk badge ────────────────────────────────────────────────────────── */
function RiskBadge({ risk }) {
  const r = riskOf(risk)
  return (
    <span style={{
      fontFamily:'var(--font-mono)', fontSize:'0.62rem', fontWeight:600,
      color:r.color, background:r.bg, border:`1px solid ${r.border}`,
      borderRadius:20, padding:'3px 10px', letterSpacing:'0.5px', flexShrink:0,
    }}>{risk}</span>
  )
}

/* ── Tooltip ────────────────────────────────────────────────────────────── */
function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background:'#fff', border:'1px solid var(--border)',
      borderRadius:'var(--radius-sm)', padding:'10px 14px',
      boxShadow:'var(--shadow)', fontFamily:'var(--font-mono)', fontSize:'0.72rem',
    }}>
      <p style={{ color:'var(--ink-2)', marginBottom:4 }}>{label}</p>
      {payload.map((p,i) => (
        <p key={i} style={{ color:p.color||'var(--accent)' }}>
          {p.name}: <b>{p.value?.toLocaleString()}</b>
        </p>
      ))}
    </div>
  )
}

/* ── Section wrapper ────────────────────────────────────────────────────── */
function Section({ title, meta, children }) {
  return (
    <div style={{
      background:'#fff', border:'1px solid var(--border)',
      borderRadius:'var(--radius)', padding:24,
      animation:'fadeIn 0.35s ease', boxShadow:'var(--shadow-sm)',
    }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between',
        marginBottom:20, paddingBottom:16, borderBottom:'1px solid var(--border)' }}>
        <h2 style={{ fontFamily:'var(--font-ui)', fontWeight:700, fontSize:'0.95rem', color:'var(--ink)' }}>
          {title}
        </h2>
        {meta && <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.65rem', color:'var(--ink-3)' }}>{meta}</span>}
      </div>
      {children}
    </div>
  )
}

/* ── Tab bar ────────────────────────────────────────────────────────────── */
function TabBar({ tabs, active, onChange }) {
  return (
    <div style={{
      display:'flex', gap:4, flexWrap:'wrap',
      borderBottom:'1px solid var(--border)', paddingBottom:0, marginBottom:20,
    }}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)} style={{
          fontFamily:'var(--font-ui)', fontWeight:active===t.id?600:400,
          fontSize:'0.82rem', padding:'9px 16px', cursor:'none', border:'none',
          background:'none', color: active===t.id ? 'var(--accent)' : 'var(--ink-3)',
          borderBottom: active===t.id ? '2px solid var(--accent)' : '2px solid transparent',
          transition:'all 0.2s', display:'flex', alignItems:'center', gap:6,
          marginBottom:'-1px',
        }}>
          {t.label}
          {t.count != null && (
            <span style={{
              fontFamily:'var(--font-mono)', fontSize:'0.6rem',
              background: active===t.id ? 'var(--accent-soft)' : 'var(--bg-hover)',
              color: active===t.id ? 'var(--accent)' : 'var(--ink-4)',
              borderRadius:10, padding:'1px 7px',
            }}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}

/* ── Alert item ─────────────────────────────────────────────────────────── */
function AlertItem({ alert, index }) {
  const [open, setOpen] = useState(false)
  const r = riskOf(alert.risk)
  return (
    <div onClick={() => setOpen(o => !o)} style={{
      borderLeft:`3px solid ${r.color}`, background:r.bg,
      borderRadius:`0 var(--radius-sm) var(--radius-sm) 0`,
      padding:'12px 16px', cursor:'none', transition:'opacity 0.2s',
      animation:`fadeUp 0.4s ${index*0.07}s ease both`,
    }}>
      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
        <span style={{ fontSize:'1.1rem', flexShrink:0 }}>{alert.icon}</span>
        <div style={{ flex:1, minWidth:0 }}>
          <p style={{ fontFamily:'var(--font-ui)', fontWeight:600, fontSize:'0.88rem',
            color:'var(--ink)', marginBottom:2 }}>{alert.title}</p>
          <p style={{ fontFamily:'var(--font-mono)', fontSize:'0.62rem', color:'var(--ink-3)' }}>
            {alert.timestamp}
          </p>
        </div>
        <RiskBadge risk={alert.risk}/>
        <span style={{ color:'var(--ink-3)', fontSize:'0.7rem', flexShrink:0 }}>{open?'▲':'▼'}</span>
      </div>
      {open && (
        <p style={{ fontFamily:'var(--font-ui)', fontSize:'0.82rem', color:'var(--ink-2)',
          lineHeight:1.6, marginTop:10, paddingTop:10, borderTop:'1px solid rgba(0,0,0,0.06)' }}>
          {alert.desc}
        </p>
      )}
    </div>
  )
}

/* ── Main dashboard ─────────────────────────────────────────────────────── */
export default function Dashboard({ analysisData }) {
  const navigate = useNavigate()
  const [data, setData]     = useState(null)
  const [tab,  setTab]      = useState('alerts')

  useEffect(() => { setData(analysisData || generateMockAnalysis()) }, [analysisData])

  if (!data) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
      minHeight:'100vh', fontFamily:'var(--font-ui)', color:'var(--ink-3)' }}>
      Loading…
    </div>
  )

  const { summary, trafficData, protocolDistribution, accessPoints,
          alerts, correlationInsights, topTalkers, pcapAnomalies, kismetAnomalies } = data

  const criticals = alerts.filter(a => a.risk==='CRITICAL').length
  const highs     = alerts.filter(a => a.risk==='HIGH').length

  const sortedAlerts = [...alerts].sort((a,b) => {
    const o = { CRITICAL:0, HIGH:1, MEDIUM:2, LOW:3 }
    return (o[a.risk]??4) - (o[b.risk]??4)
  })

  const tabs = [
    { id:'alerts',      label:'Security Alerts',   count:alerts.length },
    { id:'traffic',     label:'Traffic Graph' },
    { id:'protocols',   label:'Protocols' },
    { id:'aps',         label:'Access Points',      count:accessPoints.length },
    { id:'correlation', label:'Correlation' },
    { id:'talkers',     label:'Top Talkers' },
  ]

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)' }}>

      {/* ── Topbar ── */}
      <div style={{
        background:'#fff', borderBottom:'1px solid var(--border)',
        position:'sticky', top:0, zIndex:100,
      }}>
        <div style={{ maxWidth:1280, margin:'0 auto', padding:'0 28px',
          display:'flex', alignItems:'center', justifyContent:'space-between', height:56 }}>
          <div style={{ display:'flex', alignItems:'center', gap:16 }}>
            <button onClick={() => navigate('/')} style={{
              fontFamily:'var(--font-ui)', fontSize:'0.8rem', color:'var(--ink-3)',
              background:'none', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)',
              padding:'6px 14px', cursor:'none', transition:'all 0.2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='var(--border-hover)'; e.currentTarget.style.color='var(--ink)' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor='var(--border)'; e.currentTarget.style.color='var(--ink-3)' }}
            >← New Analysis</button>

            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <div style={{ width:24, height:24, background:'var(--accent)', borderRadius:6,
                display:'flex', alignItems:'center', justifyContent:'center' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
              </div>
              <span style={{ fontFamily:'var(--font-ui)', fontWeight:700, fontSize:'0.88rem', color:'var(--ink)' }}>
                NADS
              </span>
              <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.65rem', color:'var(--ink-3)' }}>
                / Threat Intelligence Report
              </span>
            </div>
          </div>

          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            {(criticals > 0 || highs > 0) && (
              <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.65rem',
                color:'#DC2626', background:'rgba(220,38,38,0.07)',
                border:'1px solid rgba(220,38,38,0.2)', borderRadius:20, padding:'4px 12px' }}>
                ⚠ {criticals} critical · {highs} high
              </span>
            )}
            <button
              onClick={() => {
                const blob = new Blob([JSON.stringify(data, null, 2)], { type:'application/json' })
                const url  = URL.createObjectURL(blob)
                const a = Object.assign(document.createElement('a'), { href:url, download:`nads-report-${Date.now()}.json` })
                a.click(); URL.revokeObjectURL(url)
              }}
              style={{
                fontFamily:'var(--font-ui)', fontSize:'0.78rem', color:'var(--accent)',
                background:'var(--accent-soft)', border:'1px solid rgba(26,86,219,0.2)',
                borderRadius:'var(--radius-sm)', padding:'6px 14px', cursor:'none', transition:'all 0.2s',
              }}>
              ↓ Export JSON
            </button>
            <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.65rem', color:'var(--ink-3)' }}>
              {new Date(summary.analysisTime).toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      <div style={{ maxWidth:1280, margin:'0 auto', padding:'28px 28px 60px' }}>

        {/* ── Page header ── */}
        <div style={{ marginBottom:24, animation:'fadeUp 0.4s ease both' }}>
          <h1 style={{ fontFamily:'var(--font-display)', fontSize:'2rem', color:'var(--ink)',
            marginBottom:4, letterSpacing:'-0.3px' }}>Threat Intelligence Report</h1>
          <p style={{ fontFamily:'var(--font-mono)', fontSize:'0.72rem', color:'var(--ink-3)' }}>
            {summary.pcapFile} {summary.kismetFile !== 'N/A' ? `· ${summary.kismetFile}` : ''}
          </p>
        </div>

        {/* ── Stat cards ── */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:20 }}>
          <StatCard icon="📦" label="Total Packets"   value={summary.totalPackets}     accent="var(--c1)" delay={0}/>
          <StatCard icon="📡" label="Access Points"   value={summary.totalAccessPoints} accent="var(--c2)" delay={0.07}/>
          <StatCard icon="🚨" label="Alerts"          value={summary.alertsCount}
            sub={criticals > 0 ? `${criticals} critical` : undefined} accent="var(--high)" delay={0.14}/>
          <StatCard icon="⚡" label="Risk Score" value={`${summary.riskScore}/100`}
            accent={summary.riskScore>70?'var(--high)':summary.riskScore>40?'var(--medium)':'var(--low)'} delay={0.21}/>
        </div>

        {/* ── Anomaly tags ── */}
        <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginBottom:24 }}>
          {pcapAnomalies.trafficSpike.detected && <AnomalyTag label="Traffic Spike" color="var(--medium)"/>}
          {pcapAnomalies.dnsFlood.detected     && <AnomalyTag label="DNS Flood"     color="var(--high)"/>}
          {pcapAnomalies.portScan.detected     && <AnomalyTag label="Port Scan"     color="var(--medium)"/>}
          {pcapAnomalies.icmpFlood.detected    && <AnomalyTag label="ICMP Flood"    color="var(--medium)"/>}
          {kismetAnomalies.rogueAP.detected    && <AnomalyTag label="Rogue AP"      color="var(--high)"/>}
          {kismetAnomalies.evilTwin.detected   && <AnomalyTag label="Evil Twin"     color="var(--high)"/>}
          {kismetAnomalies.openNetworks.detected && <AnomalyTag label="Open Networks" color="var(--low)"/>}
          {kismetAnomalies.deviceSurge.detected && <AnomalyTag label="Device Surge" color="var(--medium)"/>}
        </div>

        {/* ── Tabs + section ── */}
        <div style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:'var(--radius)', padding:24, boxShadow:'var(--shadow-sm)' }}>
          <TabBar tabs={tabs} active={tab} onChange={setTab}/>

          {tab === 'alerts' && (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {sortedAlerts.map((a,i) => <AlertItem key={a.id} alert={a} index={i}/>)}
            </div>
          )}

          {tab === 'traffic' && (
            <div>
              <p style={{ fontFamily:'var(--font-mono)', fontSize:'0.68rem', color:'var(--ink-3)', marginBottom:16 }}>
                24-HOUR PACKET TIMELINE
              </p>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={trafficData} margin={{ top:10, right:20, left:0, bottom:0 }}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#1A56DB" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#1A56DB" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#DC2626" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#DC2626" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false}/>
                  <XAxis dataKey="time" stroke="var(--border-hover)"
                    tick={{ fontSize:10, fill:'#4A5568', fontFamily:'JetBrains Mono' }} interval={3}/>
                  <YAxis stroke="var(--border-hover)"
                    tick={{ fontSize:10, fill:'#4A5568', fontFamily:'JetBrains Mono' }}/>
                  <Tooltip content={<ChartTip/>}/>
                  <Area type="monotone" dataKey="packets"   name="Packets"   stroke="#1A56DB" fill="url(#g1)" strokeWidth={2}/>
                  <Area type="monotone" dataKey="anomalies" name="Anomalies" stroke="#DC2626" fill="url(#g2)" strokeWidth={2}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {tab === 'protocols' && (
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:32, alignItems:'center' }}>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={protocolDistribution} cx="50%" cy="50%" innerRadius={65} outerRadius={105}
                    paddingAngle={3} dataKey="value">
                    {protocolDistribution.map((e,i) => (
                      <Cell key={i} fill={e.color} stroke="#fff" strokeWidth={2}/>
                    ))}
                  </Pie>
                  <Tooltip formatter={v => [`${v}%`, 'Share']}
                    contentStyle={{ fontFamily:'JetBrains Mono', fontSize:'0.72rem',
                      border:'1px solid var(--border)', borderRadius:6 }}/>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {protocolDistribution.map(p => (
                  <div key={p.name} style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ width:10, height:10, borderRadius:2, background:p.color, flexShrink:0 }}/>
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.72rem',
                      color:'var(--ink-2)', width:40 }}>{p.name}</span>
                    <div style={{ flex:1, height:5, background:'var(--bg-hover)', borderRadius:3, overflow:'hidden' }}>
                      <div style={{ width:`${p.value}%`, height:'100%', background:p.color,
                        borderRadius:3, transition:'width 1s ease' }}/>
                    </div>
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.68rem',
                      color:p.color, width:32, textAlign:'right' }}>{p.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'aps' && (
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse',
                fontFamily:'var(--font-ui)', fontSize:'0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom:'1px solid var(--border)' }}>
                    {['SSID','BSSID','Ch','Encryption','Signal','Clients','Status'].map(h => (
                      <th key={h} style={{ textAlign:'left', padding:'8px 12px', fontFamily:'var(--font-mono)',
                        fontSize:'0.62rem', color:'var(--ink-3)', letterSpacing:'1px',
                        textTransform:'uppercase', fontWeight:500 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {accessPoints.map((ap, i) => (
                    <tr key={ap.id} style={{
                      borderBottom:'1px solid var(--bg-hover)',
                      background: ap.anomaly ? riskOf(ap.anomaly==='EVIL_TWIN'||ap.anomaly==='ROGUE_AP'?'HIGH':'MEDIUM').bg : 'transparent',
                      animation:`fadeUp 0.3s ${i*0.04}s ease both`,
                    }}>
                      <td style={{ padding:'10px 12px', fontWeight:600, color:'var(--ink)' }}>{ap.ssid}</td>
                      <td style={{ padding:'10px 12px', fontFamily:'var(--font-mono)', fontSize:'0.68rem', color:'var(--ink-3)' }}>{ap.bssid}</td>
                      <td style={{ padding:'10px 12px', color:'var(--ink-2)' }}>{ap.channel}</td>
                      <td style={{ padding:'10px 12px' }}>
                        <span style={{
                          fontFamily:'var(--font-mono)', fontSize:'0.65rem', padding:'2px 8px',
                          borderRadius:4, border:'1px solid',
                          color: ap.encryption==='OPEN'?'#DC2626':ap.encryption==='WPA3'?'#059669':'var(--medium)',
                          borderColor: ap.encryption==='OPEN'?'rgba(220,38,38,0.3)':ap.encryption==='WPA3'?'rgba(5,150,105,0.3)':'rgba(217,119,6,0.3)',
                        }}>{ap.encryption}</span>
                      </td>
                      <td style={{ padding:'10px 12px', fontFamily:'var(--font-mono)', fontSize:'0.75rem',
                        color: ap.signal>-60?'#059669':ap.signal>-75?'var(--medium)':'var(--high)' }}>
                        {ap.signal} dBm
                      </td>
                      <td style={{ padding:'10px 12px', color:'var(--ink-2)' }}>{ap.clients}</td>
                      <td style={{ padding:'10px 12px' }}>
                        {ap.anomaly
                          ? <RiskBadge risk={ap.anomaly==='EVIL_TWIN'||ap.anomaly==='ROGUE_AP'?'HIGH':'MEDIUM'}/>
                          : <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.65rem', color:'#059669' }}>✓ Clean</span>
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'correlation' && (
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:14 }}>
              {correlationInsights.map(ins => {
                const r = riskOf(ins.risk)
                return (
                  <div key={ins.id} style={{
                    border:`1px solid ${r.border}`, borderRadius:'var(--radius)',
                    padding:18, background:r.bg, display:'flex', flexDirection:'column', gap:10,
                    animation:`fadeUp 0.4s ${ins.id*0.1}s ease both`,
                  }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <RiskBadge risk={ins.risk}/>
                      <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.65rem',
                        color: ins.confidence>80?'#DC2626':ins.confidence>60?'var(--medium)':'var(--ink-3)' }}>
                        {ins.confidence}% confidence
                      </span>
                    </div>
                    <p style={{ fontFamily:'var(--font-ui)', fontWeight:600, fontSize:'0.88rem', color:'var(--ink)' }}>
                      {ins.title}
                    </p>
                    <p style={{ fontFamily:'var(--font-ui)', fontSize:'0.8rem', color:'var(--ink-2)', lineHeight:1.6 }}>
                      {ins.description}
                    </p>
                    <div style={{ display:'flex', gap:6 }}>
                      {ins.sources.map(s => (
                        <span key={s} style={{ fontFamily:'var(--font-mono)', fontSize:'0.62rem',
                          color:'var(--accent)', background:'var(--accent-soft)',
                          border:'1px solid rgba(26,86,219,0.15)', borderRadius:4, padding:'2px 8px' }}>{s}</span>
                      ))}
                    </div>
                    <div style={{ height:4, background:'rgba(0,0,0,0.08)', borderRadius:2, overflow:'hidden' }}>
                      <div style={{ width:`${ins.confidence}%`, height:'100%', background:r.color,
                        borderRadius:2, transition:'width 1.2s ease' }}/>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {tab === 'talkers' && (
            <div>
              <p style={{ fontFamily:'var(--font-mono)', fontSize:'0.68rem', color:'var(--ink-3)', marginBottom:16 }}>
                TOP PACKET SOURCES
              </p>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={topTalkers} margin={{ top:10, right:20, left:0, bottom:30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false}/>
                  <XAxis dataKey="ip" stroke="var(--border-hover)"
                    tick={{ fontSize:9, fill:'#4A5568', fontFamily:'JetBrains Mono' }}
                    angle={-30} textAnchor="end"/>
                  <YAxis stroke="var(--border-hover)"
                    tick={{ fontSize:10, fill:'#4A5568', fontFamily:'JetBrains Mono' }}/>
                  <Tooltip content={<ChartTip/>}/>
                  <Bar dataKey="packets" name="Packets" radius={[4,4,0,0]}>
                    {topTalkers.map((e,i) => (
                      <Cell key={i} fill={e.anomaly ? '#DC2626' : '#1A56DB'} opacity={0.85}/>
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div style={{ display:'flex', gap:20, justifyContent:'center', marginTop:12,
                fontFamily:'var(--font-mono)', fontSize:'0.65rem', color:'var(--ink-3)' }}>
                <span><span style={{ color:'#DC2626' }}>■</span> Anomalous source</span>
                <span><span style={{ color:'#1A56DB' }}>■</span> Normal source</span>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

function AnomalyTag({ label, color }) {
  return (
    <span style={{
      fontFamily:'var(--font-mono)', fontSize:'0.65rem', fontWeight:500,
      color, border:`1px solid ${color}`, borderRadius:20,
      padding:'4px 12px', opacity:0.9,
      background: color==='var(--high)'?'rgba(220,38,38,0.05)':
                  color==='var(--medium)'?'rgba(217,119,6,0.05)':'rgba(5,150,105,0.05)',
    }}>{label}</span>
  )
}
