import React, { useState, useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { useAnalysis } from '../hooks/useAnalysis.js'
import MetalNetwork from '../components/MetalNetwork.jsx'

/* ── Loader ────────────────────────────────────────────────────────────── */
function Loader({ message }) {
  const [dots, setDots] = useState('')
  useEffect(() => {
    const i = setInterval(() => setDots(d => d.length >= 3 ? '' : d + '.'), 400)
    return () => clearInterval(i)
  }, [])

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(244,246,249,0.93)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexDirection: 'column', gap: 28,
    }}>
      <div style={{ position: 'relative', width: 90, height: 90 }}>
        <svg width="90" height="90" viewBox="0 0 90 90">
          <circle cx="45" cy="45" r="38" fill="none" stroke="#D5DAE5" strokeWidth="2.5"/>
          <circle cx="45" cy="45" r="38" fill="none" stroke="#1A56DB" strokeWidth="2.5"
            strokeDasharray="60 180" strokeLinecap="round">
            <animateTransform attributeName="transform" type="rotate"
              from="0 45 45" to="360 45 45" dur="1.1s" repeatCount="indefinite"/>
          </circle>
          <circle cx="45" cy="45" r="24" fill="none" stroke="#1A56DB" strokeWidth="1.5"
            strokeDasharray="30 120" strokeLinecap="round" opacity="0.45">
            <animateTransform attributeName="transform" type="rotate"
              from="360 45 45" to="0 45 45" dur="1.8s" repeatCount="indefinite"/>
          </circle>
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex',
          alignItems: 'center', justifyContent: 'center' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="#1A56DB" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
        </div>
      </div>

      <div style={{ textAlign: 'center' }}>
        <p style={{ fontFamily: 'var(--font-ui)', fontWeight: 600, color: 'var(--ink)',
          fontSize: '1rem', marginBottom: 6 }}>
          {message}{dots}
        </p>
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
          color: 'var(--ink-3)', letterSpacing: '0.5px' }}>
          NADS · Network Anomaly Detection System
        </p>
      </div>

      <div style={{ width: 200, height: 3, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
        <div style={{
          height: '100%', borderRadius: 2,
          backgroundImage: 'linear-gradient(90deg, #1A56DB 0%, #60A5FA 50%, #1A56DB 100%)',
          backgroundSize: '400px 100%',
          animation: 'shimmer 1.5s linear infinite',
        }}/>
      </div>
    </div>
  )
}

/* ── Drop zone ─────────────────────────────────────────────────────────── */
function DropZone({ accept, label, sublabel, icon, file, onDrop, onClear }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: useCallback(files => { if (files[0]) onDrop(files[0]) }, [onDrop]),
    accept, maxFiles: 1,
  })

  return (
    <div {...getRootProps()} style={{
      border: `1.5px dashed ${isDragActive ? '#1A56DB' : file ? '#059669' : 'var(--border)'}`,
      borderRadius: 'var(--radius)', padding: '22px 20px', cursor: 'none',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
      background: isDragActive ? 'rgba(26,86,219,0.04)' : file ? 'rgba(5,150,105,0.04)' : '#fff',
      transition: 'all 0.2s', position: 'relative', minHeight: 130, justifyContent: 'center',
    }}>
      <input {...getInputProps()}/>

      <div style={{
        width: 36, height: 36, borderRadius: 8, fontSize: '1.1rem',
        background: file ? 'rgba(5,150,105,0.1)' : isDragActive ? 'rgba(26,86,219,0.1)' : 'var(--bg-hover)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.2s',
      }}>
        {file ? '✓' : icon}
      </div>

      {file ? (
        <>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '0.82rem',
              color: '#059669', marginBottom: 2 }}>{file.name}</p>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-4)' }}>
              {(file.size / 1024).toFixed(1)} KB · ready to analyse
            </p>
          </div>
          <button onClick={e => { e.stopPropagation(); onClear() }} style={{
            position: 'absolute', top: 8, right: 10, background: 'none', border: 'none',
            cursor: 'none', color: 'var(--ink-4)', fontSize: '0.78rem', padding: '2px 6px',
            borderRadius: 4, transition: 'color 0.15s',
          }}
          onMouseEnter={e => e.target.style.color = '#C41E1E'}
          onMouseLeave={e => e.target.style.color = 'var(--ink-4)'}
          >✕</button>
        </>
      ) : (
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '0.83rem',
            color: 'var(--ink-2)', marginBottom: 2 }}>
            {isDragActive ? 'Release to upload' : label}
          </p>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-4)' }}>
            {sublabel}
          </p>
        </div>
      )}
    </div>
  )
}

/* ── Stat strip ────────────────────────────────────────────────────────── */
function StatStrip() {
  const items = [
    { v: 'Real-time', l: 'Packet Analysis' },
    { v: '7',         l: 'Correlation Rules' },
    { v: '4',         l: 'Risk Tiers' },
    { v: '100%',      l: 'Deterministic Results' },
  ]
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(4,1fr)',
      gap: 1, background: 'var(--border)',
      border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden',
    }}>
      {items.map(({ v, l }) => (
        <div key={l} style={{ background: '#fff', padding: '18px 20px', textAlign: 'center' }}>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem',
            color: 'var(--ink)', marginBottom: 3 }}>{v}</p>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem',
            color: 'var(--ink-3)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>{l}</p>
        </div>
      ))}
    </div>
  )
}

/* ── Feature cards ─────────────────────────────────────────────────────── */
function FeatureCards() {
  const cards = [
    { icon: '🔍', title: 'Deep Packet Inspection',
      body: 'Extracts IPs, protocols, port activity and time-series data from .pcap/.pcapng via TShark.' },
    { icon: '📶', title: 'Kismet SQLite Reader',
      body: 'Directly queries .kismet databases — no conversion. Reads BSSIDs, encryption, clients.' },
    { icon: '🔗', title: 'Correlation Engine',
      body: '7 cross-source rules fuse PCAP and Kismet into compound threat intelligence with confidence scores.' },
    { icon: '📊', title: 'Risk Scoring',
      body: 'Four-tier classification (Low → Critical) with per-alert scoring and aggregate risk.' },
  ]
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
      {cards.map(c => (
        <div key={c.title} style={{
          background: '#fff', border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', padding: 20, transition: 'all 0.2s',
        }}
        onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow)'; e.currentTarget.style.borderColor = 'var(--border-hover)' }}
        onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'var(--border)' }}
        >
          <div style={{ fontSize: '1.3rem', marginBottom: 10 }}>{c.icon}</div>
          <p style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.85rem',
            color: 'var(--ink)', marginBottom: 7 }}>{c.title}</p>
          <p style={{ fontFamily: 'var(--font-ui)', fontSize: '0.8rem',
            color: 'var(--ink-3)', lineHeight: 1.6 }}>{c.body}</p>
        </div>
      ))}
    </div>
  )
}

/* ── Main page ─────────────────────────────────────────────────────────── */
export default function LandingPage({ setAnalysisData }) {
  const navigate = useNavigate()
  const { isLoading, message, error: hookError, run } = useAnalysis()
  const [pcapFile,   setPcapFile]   = useState(null)
  const [kismetFile, setKismetFile] = useState(null)
  const [localError, setLocalError] = useState('')

  const displayError = localError || hookError || ''

  const handleAnalyze = async () => {
    setLocalError('')
    try {
      const data = await run(pcapFile, kismetFile)
      setAnalysisData(data)
      navigate('/dashboard')
    } catch { /* hook handles error state */ }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', position: 'relative' }}>
      {isLoading && <Loader message={message}/>}

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 32px 80px', position: 'relative', zIndex: 5 }}>

        {/* ── Top nav ── */}
        <nav style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '22px 0', borderBottom: '1px solid var(--border)', marginBottom: 60,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, background: 'var(--accent)', borderRadius: 8,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>
            <span style={{ fontFamily: 'var(--font-ui)', fontWeight: 700,
              fontSize: '0.95rem', color: 'var(--ink)' }}>NADS</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem',
              color: 'var(--ink-4)', background: 'var(--bg-hover)',
              padding: '2px 8px', borderRadius: 20 }}>v2.0</span>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            {['PCAP Analysis', 'Kismet', 'Correlation', 'API'].map(t => (
              <span key={t} style={{
                fontFamily: 'var(--font-ui)', fontSize: '0.82rem', fontWeight: 500,
                color: 'var(--ink-3)', padding: '6px 14px', cursor: 'none',
                borderRadius: 'var(--radius-sm)', transition: 'all 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.color = 'var(--ink)'; e.currentTarget.style.background = 'var(--bg-hover)' }}
              onMouseLeave={e => { e.currentTarget.style.color = 'var(--ink-3)'; e.currentTarget.style.background = 'transparent' }}
              >{t}</span>
            ))}
          </div>
        </nav>

        {/* ── Hero section ── */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 540px', gap: 40,
          alignItems: 'center', marginBottom: 72,
        }}>

          {/* Left — text + upload */}
          <div style={{ animation: 'fadeUp 0.6s ease both' }}>

            {/* Badges */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
              {[
                { label: 'PCAP · .pcap / .pcapng', color: '#1A56DB' },
                { label: 'Kismet · .kismet SQLite', color: '#0891B2' },
              ].map(b => (
                <span key={b.label} style={{
                  fontFamily: 'var(--font-mono)', fontSize: '0.68rem', fontWeight: 500,
                  color: b.color, background: `${b.color}14`,
                  border: `1px solid ${b.color}30`, borderRadius: 20, padding: '4px 13px',
                }}>{b.label}</span>
              ))}
            </div>

            <h1 style={{
              fontFamily: 'var(--font-display)', fontWeight: 400,
              fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', color: 'var(--ink)',
              lineHeight: 1.1, marginBottom: 20, letterSpacing: '-0.3px',
            }}>
              Network Anomaly<br/>
              <em style={{ fontStyle: 'italic', color: 'var(--accent)' }}>Detection System</em>
            </h1>

            <p style={{
              fontFamily: 'var(--font-ui)', fontSize: '1rem',
              color: 'var(--ink-2)', lineHeight: 1.75, marginBottom: 32, maxWidth: 460,
              fontWeight: 400,
            }}>
              Upload wireless captures and Kismet scans for instant anomaly
              detection, multi-source correlation, and deterministic risk
              classification. Same files always produce identical results.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 36 }}>
              {[
                ['Rogue AP & Evil Twin detection', 'Port scan & DNS flood analysis'],
                ['7 cross-source correlation rules', '4-tier risk classification'],
              ].map((row, ri) => (
                <div key={ri} style={{ display: 'flex', gap: 28 }}>
                  {row.map(f => (
                    <span key={f} style={{
                      fontFamily: 'var(--font-ui)', fontSize: '0.82rem',
                      color: 'var(--ink-3)', display: 'flex', alignItems: 'center', gap: 7,
                    }}>
                      <span style={{ color: 'var(--accent)', fontWeight: 700, fontSize: '0.9rem' }}>✓</span>
                      {f}
                    </span>
                  ))}
                </div>
              ))}
            </div>

            {/* Upload card */}
            <div style={{
              background: '#fff', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)', padding: 24,
              boxShadow: 'var(--shadow)',
            }}>
              <p style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.9rem',
                color: 'var(--ink)', marginBottom: 3 }}>Upload Evidence Files</p>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem',
                color: 'var(--ink-4)', marginBottom: 18 }}>
                Both optional — demo analysis runs without files
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                <DropZone
                  accept={{ 'application/octet-stream': ['.pcap', '.pcapng'] }}
                  label="Wireshark Capture" sublabel=".pcap / .pcapng"
                  icon="📡" file={pcapFile}
                  onDrop={setPcapFile} onClear={() => setPcapFile(null)}
                />
                <DropZone
                  accept={{ 'application/octet-stream': ['.kismet'], 'application/x-sqlite3': ['.kismet'] }}
                  label="Kismet Wireless Scan" sublabel=".kismet (SQLite database)"
                  icon="📶" file={kismetFile}
                  onDrop={setKismetFile} onClear={() => setKismetFile(null)}
                />
              </div>

              {displayError && (
                <div style={{
                  background: 'rgba(196,30,30,0.06)', border: '1px solid rgba(196,30,30,0.2)',
                  borderRadius: 'var(--radius-sm)', padding: '9px 14px', marginBottom: 12,
                  fontFamily: 'var(--font-mono)', fontSize: '0.73rem', color: '#C41E1E',
                }}>{displayError}</div>
              )}

              <button
                onClick={handleAnalyze}
                disabled={isLoading}
                style={{
                  width: '100%', padding: '13px 0',
                  background: isLoading ? 'var(--bg-hover)' : 'var(--accent)',
                  color: isLoading ? 'var(--ink-3)' : '#fff',
                  border: 'none', borderRadius: 'var(--radius)', cursor: 'none',
                  fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '0.9rem',
                  letterSpacing: '0.3px', transition: 'all 0.2s',
                  boxShadow: isLoading ? 'none' : 'var(--shadow-accent)',
                }}
                onMouseEnter={e => { if (!isLoading) e.target.style.background = '#1648C0' }}
                onMouseLeave={e => { if (!isLoading) e.target.style.background = 'var(--accent)' }}
              >
                {isLoading ? 'Analysing…' : 'Run Analysis →'}
              </button>

              <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem',
                color: 'var(--ink-4)', textAlign: 'center', marginTop: 11 }}>
                No backend? Demo mode generates deterministic results from filenames.
              </p>
            </div>
          </div>

          {/* Right — 3D chrome metal network */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            animation: 'fadeUp 0.8s 0.12s ease both', position: 'relative',
          }}>
            {/* Radial glow behind the shapes */}
            <div style={{
              position: 'absolute', width: 480, height: 480, borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(26,86,219,0.09) 0%, rgba(26,86,219,0.03) 50%, transparent 75%)',
              pointerEvents: 'none',
            }}/>
            {/* Subtle grid backdrop */}
            <div style={{
              position: 'absolute', width: 520, height: 520,
              backgroundImage: `
                linear-gradient(rgba(26,86,219,0.055) 1px, transparent 1px),
                linear-gradient(90deg, rgba(26,86,219,0.055) 1px, transparent 1px)
              `,
              backgroundSize: '44px 44px',
              borderRadius: 'var(--radius-lg)',
              pointerEvents: 'none',
            }}/>
            <MetalNetwork size={520}/>
          </div>
        </div>

        {/* ── Stats strip ── */}
        <div style={{ marginBottom: 60, animation: 'fadeUp 0.6s 0.2s ease both' }}>
          <StatStrip/>
        </div>

        {/* ── Feature cards ── */}
        <div style={{ animation: 'fadeUp 0.6s 0.3s ease both' }}>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem',
            color: 'var(--ink-4)', letterSpacing: '1.5px', textTransform: 'uppercase',
            marginBottom: 16 }}>DETECTION CAPABILITIES</p>
          <FeatureCards/>
        </div>

      </div>
    </div>
  )
}
