import React, { useEffect, useRef, useCallback } from 'react'

export default function MetalNetwork({ size = 520 }) {
  const canvasRef = useRef(null)
  const mouseRef  = useRef({ x: 0, y: 0 })   // raw mouse in page coords
  const tiltRef   = useRef({ rx: 0, ry: 0 })  // smoothed tilt angles
  const rafRef    = useRef(null)

  const handleMouseMove = useCallback((e) => {
    mouseRef.current = { x: e.clientX, y: e.clientY }
  }, [])

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [handleMouseMove])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const DPR = window.devicePixelRatio || 1
    const W = size, H = size
    canvas.width  = W * DPR
    canvas.height = H * DPR
    canvas.style.width  = W + 'px'
    canvas.style.height = H + 'px'
    ctx.scale(DPR, DPR)

    let t = 0

    /* ── Chrome gradient factory ─────────────────────────────────── */
    function chromeLinear(x1, y1, x2, y2, alpha = 1) {
      const g = ctx.createLinearGradient(x1, y1, x2, y2)
      g.addColorStop(0.00, `rgba(255,255,255,${alpha})`)
      g.addColorStop(0.18, `rgba(230,238,248,${alpha * 0.95})`)
      g.addColorStop(0.38, `rgba(165,182,205,${alpha * 0.88})`)
      g.addColorStop(0.55, `rgba(90,108,132,${alpha * 0.82})`)
      g.addColorStop(0.72, `rgba(48,60,78,${alpha * 0.78})`)
      g.addColorStop(0.88, `rgba(130,148,170,${alpha * 0.72})`)
      g.addColorStop(1.00, `rgba(200,215,232,${alpha * 0.65})`)
      return g
    }

    function chromeRadial(cx, cy, r0, r1, alpha = 1) {
      const g = ctx.createRadialGradient(cx - r1*0.3, cy - r1*0.3, r0, cx, cy, r1)
      g.addColorStop(0.00, `rgba(255,255,255,${alpha})`)
      g.addColorStop(0.20, `rgba(235,242,252,${alpha * 0.96})`)
      g.addColorStop(0.45, `rgba(175,192,215,${alpha * 0.90})`)
      g.addColorStop(0.70, `rgba(75,92,115,${alpha * 0.82})`)
      g.addColorStop(0.88, `rgba(38,48,62,${alpha * 0.75})`)
      g.addColorStop(1.00, `rgba(95,112,135,${alpha * 0.65})`)
      return g
    }

    /* ── Project a 3D point onto 2D canvas ───────────────────────── */
    // Simple orthographic projection with X and Y rotation
    function project3D(px, py, pz, rx, ry) {
      // Rotate around Y (rx = tilt left/right)
      const cosY = Math.cos(ry), sinY = Math.sin(ry)
      const x1 = px * cosY - pz * sinY
      const z1 = px * sinY + pz * cosY
      // Rotate around X (rx = tilt up/down)
      const cosX = Math.cos(rx), sinX = Math.sin(rx)
      const y1 = py * cosX - z1 * sinX
      const z2 = py * sinX + z1 * cosX
      // Perspective divide
      const fov   = 600
      const scale = fov / (fov + z2)
      return { x: x1 * scale, y: y1 * scale, z: z2, scale }
    }

    /* ── Draw one chrome spoke with full 3D depth shading ─────────── */
    function drawSpoke3D(ctx, cx, cy, p1, p2, thickness, alpha) {
      const dx = p2.x - p1.x
      const dy = p2.y - p1.y
      const len = Math.hypot(dx, dy)
      if (len < 1) return

      const thick = Math.max(3, thickness * ((p1.scale + p2.scale) / 2))

      // Main tube with chrome gradient along the spoke
      const grad = chromeLinear(
        cx + p1.x, cy + p1.y,
        cx + p2.x, cy + p2.y,
        alpha
      )

      ctx.save()
      ctx.shadowColor = `rgba(0,0,0,0.22)`
      ctx.shadowBlur  = thick * 1.5
      ctx.strokeStyle = grad
      ctx.lineWidth   = thick
      ctx.lineCap     = 'round'
      ctx.beginPath()
      ctx.moveTo(cx + p1.x, cy + p1.y)
      ctx.lineTo(cx + p2.x, cy + p2.y)
      ctx.stroke()
      ctx.restore()

      // Bright highlight stripe (top edge of tube)
      const perpX = -(dy / len) * thick * 0.28
      const perpY =  (dx / len) * thick * 0.28
      ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.55})`
      ctx.lineWidth   = thick * 0.28
      ctx.lineCap     = 'round'
      ctx.beginPath()
      ctx.moveTo(cx + p1.x + perpX, cy + p1.y + perpY)
      ctx.lineTo(cx + p2.x + perpX * 0.6, cy + p2.y + perpY * 0.6)
      ctx.stroke()

      // Secondary highlight (lower, subtler)
      ctx.strokeStyle = `rgba(200,218,240,${alpha * 0.25})`
      ctx.lineWidth   = thick * 0.12
      ctx.beginPath()
      ctx.moveTo(cx + p1.x - perpX * 0.6, cy + p1.y - perpY * 0.6)
      ctx.lineTo(cx + p2.x - perpX * 0.3, cy + p2.y - perpY * 0.3)
      ctx.stroke()
    }

    /* ── Draw chrome ball end-cap ─────────────────────────────────── */
    function drawBall3D(ctx, cx, cy, p, baseR, alpha) {
      const r = Math.max(3.5, baseR * p.scale)

      // Depth shadow
      ctx.save()
      ctx.shadowColor = `rgba(0,0,0,0.35)`
      ctx.shadowBlur  = r * 2.5
      ctx.beginPath()
      ctx.arc(cx + p.x, cy + p.y, r, 0, Math.PI * 2)
      ctx.fillStyle = chromeRadial(cx + p.x, cy + p.y, 0, r, alpha)
      ctx.fill()
      ctx.restore()

      // Primary specular — sharp white hot spot
      ctx.beginPath()
      ctx.arc(cx + p.x - r * 0.32, cy + p.y - r * 0.32, r * 0.38, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255,255,255,${alpha * 0.92})`
      ctx.fill()

      // Secondary softer highlight
      ctx.beginPath()
      ctx.arc(cx + p.x - r * 0.12, cy + p.y + r * 0.3, r * 0.2, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(200,220,245,${alpha * 0.45})`
      ctx.fill()

      // Rim reflection at bottom
      ctx.beginPath()
      ctx.arc(cx + p.x + r * 0.3, cy + p.y + r * 0.35, r * 0.15, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(180,200,225,${alpha * 0.35})`
      ctx.fill()
    }

    /* ── Draw hub at center ──────────────────────────────────────── */
    function drawHub3D(ctx, cx, cy, r, alpha) {
      ctx.save()
      ctx.shadowColor = `rgba(0,0,0,0.4)`
      ctx.shadowBlur  = r * 3
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fillStyle = chromeRadial(cx, cy, 0, r, alpha)
      ctx.fill()
      ctx.restore()

      // Large hot-spot
      ctx.beginPath()
      ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.45, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255,255,255,${alpha * 0.88})`
      ctx.fill()

      // Mid specular
      ctx.beginPath()
      ctx.arc(cx - r * 0.05, cy - r * 0.05, r * 0.22, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(235,245,255,${alpha * 0.6})`
      ctx.fill()

      // Rim highlight
      ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.35})`
      ctx.lineWidth   = 1.2
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()
    }

    /* ── Draw one full asterisk with 3D cursor tilt ───────────────── */
    function drawAsterix(
      cx, cy,            // canvas center of this shape
      spokeLen,          // base spoke length in 3D units
      spokeCount,        // number of spokes
      spinZ,             // auto-spin angle
      globalRx, globalRy, // cursor tilt
      selfRx, selfRy,    // shape's own resting tilt
      alpha,
      hubR,
      spokeThick,
      ballR
    ) {
      const rx = selfRx + globalRx
      const ry = selfRy + globalRy

      // Build 3D endpoints for all spokes
      const spokes = []
      for (let i = 0; i < spokeCount; i++) {
        const baseAngle = (i / spokeCount) * Math.PI * 2 + spinZ
        // Spread spokes into a cone shape in 3D (not just flat)
        const elevAngle = (i % 2 === 0) ? 0.18 : -0.18  // alternating slight elevation
        const x3 = Math.cos(baseAngle) * Math.cos(elevAngle) * spokeLen
        const y3 = Math.sin(elevAngle) * spokeLen * 0.4
        const z3 = Math.sin(baseAngle) * Math.cos(elevAngle) * spokeLen

        const tip = project3D(x3, y3, z3, rx, ry)
        spokes.push(tip)
      }

      // Sort back-to-front for painter's algorithm
      const origin = project3D(0, 0, 0, rx, ry)
      const sorted = spokes
        .map((tip, i) => ({ tip, i }))
        .sort((a, b) => a.tip.z - b.tip.z)

      // Draw back spokes first
      sorted.forEach(({ tip }) => {
        const depth = Math.max(0.3, (tip.scale + 0.5) * 0.5)
        drawSpoke3D(ctx, cx, cy, origin, tip, spokeThick * depth, alpha * Math.max(0.55, depth))
        drawBall3D(ctx, cx, cy, tip, ballR, alpha * Math.max(0.6, depth))
      })

      // Hub last (on top of all spokes)
      drawHub3D(ctx, cx + origin.x, cy + origin.y, hubR, alpha)
    }

    /* ── Connector lines between asterisks ─────────────────────────── */
    function drawConnector(x1, y1, x2, y2, alpha) {
      const grad = ctx.createLinearGradient(x1, y1, x2, y2)
      grad.addColorStop(0,   `rgba(160,175,195,${alpha * 0.0})`)
      grad.addColorStop(0.2, `rgba(190,205,225,${alpha * 0.55})`)
      grad.addColorStop(0.5, `rgba(210,222,238,${alpha * 0.75})`)
      grad.addColorStop(0.8, `rgba(190,205,225,${alpha * 0.55})`)
      grad.addColorStop(1,   `rgba(160,175,195,${alpha * 0.0})`)
      ctx.save()
      ctx.strokeStyle = grad
      ctx.lineWidth   = 1.4
      ctx.setLineDash([5, 9])
      ctx.lineDashOffset = -t * 18   // animated dash flow
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()
    }

    /* ── Main render loop ─────────────────────────────────────────── */
    const render = () => {
      t += 0.007
      ctx.clearRect(0, 0, W, H)

      // Compute cursor tilt relative to canvas center
      const rect     = canvas.getBoundingClientRect()
      const canvasCx = rect.left + W / 2
      const canvasCy = rect.top  + H / 2

      const mx = mouseRef.current.x - canvasCx
      const my = mouseRef.current.y - canvasCy

      // Max tilt of ±30° based on cursor distance from center
      const maxTilt  = 0.52   // radians (~30°)
      const targetRy =  (mx / (W * 0.7)) * maxTilt
      const targetRx = -(my / (H * 0.7)) * maxTilt

      // Smooth tilt follow with lag
      tiltRef.current.rx += (targetRx - tiltRef.current.rx) * 0.06
      tiltRef.current.ry += (targetRy - tiltRef.current.ry) * 0.06

      const gRx = tiltRef.current.rx
      const gRy = tiltRef.current.ry

      // Three asterisk positions (in canvas space)
      const cx = W / 2
      const cy = H / 2

      const shapes = [
        {
          // BIG centre-left — dominant shape
          x:         cx - 55,
          y:         cy + 20,
          spokeLen:  105,
          spokes:    10,
          spin:      t * 0.22,
          selfRx:    0.15,
          selfRy:    0.08,
          alpha:     0.97,
          hubR:      14,
          thick:     9,
          ballR:     8.5,
          floatX:    Math.sin(t * 0.55) * 10,
          floatY:    Math.cos(t * 0.42) * 12,
        },
        {
          // MEDIUM top-right
          x:         cx + 145,
          y:         cy - 105,
          spokeLen:  72,
          spokes:    10,
          spin:      -t * 0.31 + 0.6,
          selfRx:    0.45,
          selfRy:   -0.2,
          alpha:     0.90,
          hubR:      10,
          thick:     6.5,
          ballR:     6,
          floatX:    Math.cos(t * 0.68 + 1) * 8,
          floatY:    Math.sin(t * 0.82 + 1) * 9,
        },
        {
          // SMALL bottom-right
          x:         cx + 160,
          y:         cy + 115,
          spokeLen:  52,
          spokes:    10,
          spin:      t * 0.45 + 2,
          selfRx:    0.7,
          selfRy:    0.3,
          alpha:     0.80,
          hubR:      7.5,
          thick:     5,
          ballR:     4.5,
          floatX:    Math.sin(t * 0.9 + 2) * 7,
          floatY:    Math.cos(t * 0.75 + 2) * 8,
        },
      ]

      // Connector lines
      const pos = shapes.map(s => ({ x: s.x + s.floatX, y: s.y + s.floatY }))
      drawConnector(pos[0].x, pos[0].y, pos[1].x, pos[1].y, 0.55)
      drawConnector(pos[0].x, pos[0].y, pos[2].x, pos[2].y, 0.45)
      drawConnector(pos[1].x, pos[1].y, pos[2].x, pos[2].y, 0.38)

      // Draw asterisks (smallest first so big one renders on top)
      ;[2, 1, 0].forEach(i => {
        const s = shapes[i]
        drawAsterix(
          s.x + s.floatX,
          s.y + s.floatY,
          s.spokeLen, s.spokes,
          s.spin,
          gRx * (1 - i * 0.15),   // cursor effect slightly less on smaller shapes
          gRy * (1 - i * 0.15),
          s.selfRx, s.selfRy,
          s.alpha,
          s.hubR, s.thick, s.ballR
        )
      })

      rafRef.current = requestAnimationFrame(render)
    }

    render()
    return () => cancelAnimationFrame(rafRef.current)
  }, [size])

  return (
    <canvas
      ref={canvasRef}
      style={{ display: 'block', pointerEvents: 'none' }}
    />
  )
}
