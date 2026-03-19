import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null } }
  static getDerivedStateFromError(e) { return { hasError: true, error: e } }
  componentDidCatch(e, i) { console.error('NADS ErrorBoundary:', e, i) }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex',
        alignItems:'center', justifyContent:'center', padding:40 }}>
        <div style={{ maxWidth:520, background:'#fff', border:'1px solid var(--border)',
          borderRadius:'var(--radius-lg)', padding:40, boxShadow:'var(--shadow)' }}>
          <p style={{ fontFamily:'var(--font-mono)', fontSize:'0.7rem', color:'#DC2626',
            letterSpacing:'1px', marginBottom:12 }}>RUNTIME ERROR</p>
          <h2 style={{ fontFamily:'var(--font-display)', fontSize:'1.6rem', color:'var(--ink)', marginBottom:12 }}>
            Something went wrong
          </h2>
          <pre style={{ background:'var(--bg)', border:'1px solid var(--border)',
            borderRadius:'var(--radius-sm)', padding:14, fontSize:'0.72rem',
            fontFamily:'var(--font-mono)', color:'#DC2626', overflow:'auto',
            maxHeight:120, marginBottom:24 }}>
            {this.state.error?.message}
          </pre>
          <button onClick={() => window.location.href='/'} style={{
            fontFamily:'var(--font-ui)', fontWeight:600, padding:'10px 24px',
            background:'var(--accent)', color:'#fff', border:'none',
            borderRadius:'var(--radius)', cursor:'pointer' }}>
            Reload Application
          </button>
        </div>
      </div>
    )
  }
}
