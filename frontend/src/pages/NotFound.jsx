import React from 'react'
import { useNavigate } from 'react-router-dom'

export default function NotFound() {
  const navigate = useNavigate()
  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex',
      alignItems:'center', justifyContent:'center', fontFamily:'var(--font-ui)' }}>
      <div style={{ textAlign:'center', maxWidth:420 }}>
        <p style={{ fontFamily:'var(--font-mono)', fontSize:'0.72rem', color:'var(--accent)',
          letterSpacing:'2px', marginBottom:16 }}>ERROR 404</p>
        <h1 style={{ fontFamily:'var(--font-display)', fontSize:'4rem', color:'var(--ink)',
          marginBottom:12, letterSpacing:'-1px' }}>Page not found</h1>
        <p style={{ color:'var(--ink-3)', marginBottom:32, lineHeight:1.6 }}>
          The requested endpoint does not exist in this system.
        </p>
        <button onClick={() => navigate('/')} style={{
          fontFamily:'var(--font-ui)', fontWeight:600, fontSize:'0.88rem',
          padding:'11px 28px', background:'var(--accent)', color:'#fff',
          border:'none', borderRadius:'var(--radius)', cursor:'none',
          boxShadow:'var(--shadow-accent)',
        }}>← Return to Dashboard</button>
      </div>
    </div>
  )
}
