import React, { useEffect, useRef, useState } from 'react'

export default function CustomCursor() {
  const dotRef    = useRef(null)
  const ringRef   = useRef(null)
  const trailsRef = useRef([])
  const mouse     = useRef({ x: 0, y: 0 })
  const ring      = useRef({ x: 0, y: 0 })
  const vel       = useRef({ x: 0, y: 0 })
  const prevPos   = useRef({ x: 0, y: 0 })
  const raf       = useRef(null)
  const [clicking, setClicking] = useState(false)
  const [onLink,   setOnLink]   = useState(false)

  useEffect(() => {
    const move = (e) => {
      vel.current.x = e.clientX - prevPos.current.x
      vel.current.y = e.clientY - prevPos.current.y
      prevPos.current = { x: e.clientX, y: e.clientY }
      mouse.current   = { x: e.clientX, y: e.clientY }

      // Check hovered element
      const el = document.elementFromPoint(e.clientX, e.clientY)
      const isInteractive = el && (
        el.tagName === 'A' || el.tagName === 'BUTTON' || el.tagName === 'INPUT' ||
        el.closest('a') || el.closest('button') || el.closest('[role="button"]') ||
        window.getComputedStyle(el).cursor === 'pointer'
      )
      setOnLink(!!isInteractive)
    }

    const down = () => setClicking(true)
    const up   = () => setClicking(false)

    window.addEventListener('mousemove', move)
    window.addEventListener('mousedown', down)
    window.addEventListener('mouseup', up)

    const animate = () => {
      // Smooth ring follows mouse with lag
      ring.current.x += (mouse.current.x - ring.current.x) * 0.14
      ring.current.y += (mouse.current.y - ring.current.y) * 0.14

      if (dotRef.current) {
        dotRef.current.style.left = `${mouse.current.x}px`
        dotRef.current.style.top  = `${mouse.current.y}px`
      }
      if (ringRef.current) {
        ringRef.current.style.left = `${ring.current.x}px`
        ringRef.current.style.top  = `${ring.current.y}px`
      }
      raf.current = requestAnimationFrame(animate)
    }
    raf.current = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mousedown', down)
      window.removeEventListener('mouseup', up)
      cancelAnimationFrame(raf.current)
    }
  }, [])

  const speed = Math.sqrt(vel.current.x ** 2 + vel.current.y ** 2)

  // Dot — exact mouse position
  const dotSize = clicking ? 6 : 5
  const ringSize = onLink ? 44 : clicking ? 20 : 32

  return (
    <>
      {/* Precise dot */}
      <div ref={dotRef} style={{
        position:      'fixed',
        pointerEvents: 'none',
        zIndex:        99999,
        width:         dotSize,
        height:        dotSize,
        borderRadius:  '50%',
        background:    onLink ? 'var(--accent)' : 'var(--ink)',
        transform:     'translate(-50%, -50%)',
        transition:    'width 0.15s, height 0.15s, background 0.2s',
        willChange:    'left, top',
      }}/>

      {/* Lagged scanner ring */}
      <div ref={ringRef} style={{
        position:      'fixed',
        pointerEvents: 'none',
        zIndex:        99998,
        width:         ringSize,
        height:        ringSize,
        borderRadius:  '50%',
        border:        `1.5px solid ${onLink ? 'var(--accent)' : 'rgba(13,17,23,0.35)'}`,
        transform:     'translate(-50%, -50%)',
        transition:    'width 0.2s ease, height 0.2s ease, border-color 0.2s',
        willChange:    'left, top',
      }}>
        {/* Scanner tick marks at cardinal points */}
        {!onLink && <>
          <span style={{ position:'absolute', top:'-4px', left:'50%', transform:'translateX(-50%)', width:'1px', height:'6px', background:'rgba(13,17,23,0.4)' }}/>
          <span style={{ position:'absolute', bottom:'-4px', left:'50%', transform:'translateX(-50%)', width:'1px', height:'6px', background:'rgba(13,17,23,0.4)' }}/>
          <span style={{ position:'absolute', left:'-4px', top:'50%', transform:'translateY(-50%)', width:'6px', height:'1px', background:'rgba(13,17,23,0.4)' }}/>
          <span style={{ position:'absolute', right:'-4px', top:'50%', transform:'translateY(-50%)', width:'6px', height:'1px', background:'rgba(13,17,23,0.4)' }}/>
        </>}
      </div>
    </>
  )
}
