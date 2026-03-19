/**
 * Deterministic pseudo-random generator seeded by a string.
 * Same seed → same sequence every time. Fixes the "different results per upload" bug.
 */
function seededRng(seed) {
  let h = 2166136261 >>> 0
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0
  }
  return () => {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5
    return (h >>> 0) / 4294967296
  }
}

export function generateMockAnalysis(pcapName, kismetName) {
  // Seed from filenames — same files always produce identical results
  const seed = `${pcapName || 'demo'}_${kismetName || 'demo'}`
  const rng  = seededRng(seed)
  const ri   = (min, max) => Math.floor(rng() * (max - min + 1)) + min
  const rb   = (prob = 0.5) => rng() < prob

  const totalPackets = ri(12000, 58000)
  const apCount      = ri(6, 18)
  const riskBase     = ri(42, 88)

  return {
    summary: {
      totalPackets,
      totalAccessPoints: apCount,
      alertsCount:       ri(4, 14),
      riskScore:         riskBase,
      analysisTime:      new Date().toISOString(),
      pcapFile:          pcapName  || 'demo_capture.pcap',
      kismetFile:        kismetName || 'demo_scan.kismet',
    },
    trafficData:           buildTimeline(rng, totalPackets),
    protocolDistribution:  buildProtocols(rng),
    accessPoints:          buildAccessPoints(rng, apCount),
    alerts:                buildAlerts(rng),
    pcapAnomalies:         buildPcapAnomalies(rng),
    kismetAnomalies:       buildKismetAnomalies(rng),
    correlationInsights:   buildInsights(rng),
    topTalkers:            buildTalkers(rng),
  }
}

function buildTimeline(rng, total) {
  const base = total / 24
  return Array.from({ length: 24 }, (_, h) => {
    const spike = (h === 14 || h === 18) ? 3.5 + rng() * 2 : 1
    const packets = Math.floor((base + rng() * base * 0.4) * spike)
    return {
      time:      `${String(h).padStart(2,'0')}:00`,
      packets,
      anomalies: spike > 2 ? Math.floor(rng() * 8) + 2 : Math.floor(rng() * 2),
    }
  })
}

function buildProtocols(rng) {
  const raw = [
    { name: 'TCP',   color: '#1A56DB' },
    { name: 'UDP',   color: '#0891B2' },
    { name: 'DNS',   color: '#059669' },
    { name: 'ICMP',  color: '#D97706' },
    { name: 'ARP',   color: '#DC2626' },
    { name: 'HTTP',  color: '#7C3AED' },
  ]
  const weights = [40 + rng()*15, 20 + rng()*10, 8 + rng()*5,
                   5  + rng()*5,  3  + rng()*3,  4 + rng()*4]
  const total   = weights.reduce((a, b) => a + b, 0)
  return raw.map((p, i) => ({ ...p, value: Math.round(weights[i] / total * 100) }))
}

function buildAccessPoints(rng, count) {
  const ssids = ['CorpWiFi','GuestNet','IoT-Hub','CorpWiFi','NETGEAR-5G',
                 'HP-Print','Unknown_AP','CorpGuest','FreePublicWifi','Aruba-Corp']
  const encs  = ['WPA3','WPA2','WPA2','WPA2-Enterprise','OPEN','WEP','WPA','WPA2','OPEN','WPA3']
  const manuf = ['Cisco','Aruba','TP-Link','Netgear','Unknown','HP','Unknown','Aruba','Unknown','Cisco']
  const anomTypes = [null, null, null, 'EVIL_TWIN', 'ROGUE_AP', 'OPEN_NETWORK', 'WEAK_ENCRYPTION']

  return Array.from({ length: count }, (_, i) => {
    const enc = encs[i % encs.length]
    const an  = anomTypes[Math.floor(rng() * anomTypes.length)]
    return {
      id:          i + 1,
      ssid:        ssids[i % ssids.length],
      bssid:       Array.from({ length: 6 }, () =>
        Math.floor(rng() * 256).toString(16).padStart(2,'0').toUpperCase()
      ).join(':'),
      channel:     [1,6,11,36,40,44,48][Math.floor(rng()*7)],
      encryption:  enc,
      signal:      -(Math.floor(rng() * 50) + 40),
      clients:     Math.floor(rng() * 18),
      deviceType:  rng() > 0.5 ? 'Router' : 'Access Point',
      anomaly:     enc === 'OPEN' ? 'OPEN_NETWORK' : enc === 'WEP' ? 'WEAK_ENCRYPTION' : an,
      firstSeen:   new Date(Date.now() - rng() * 3600000).toISOString(),
      manufacturer: manuf[i % manuf.length],
    }
  })
}

function buildAlerts(rng) {
  const pool = [
    { type:'PORT_SCAN',    icon:'🔍', title:'Port Scan Detected',
      desc:'Source 192.168.1.47 scanned 847 ports across multiple targets. Automated reconnaissance tool likely in use.',
      risk:'MEDIUM' },
    { type:'EVIL_TWIN',   icon:'👥', title:'Evil Twin Access Point',
      desc:'SSID "CorpWiFi" found broadcasting from 3 distinct BSSIDs — classic MITM impersonation attack.',
      risk:'HIGH' },
    { type:'DNS_FLOOD',   icon:'🌊', title:'DNS Flood Detected',
      desc:'312 DNS queries/second detected — 3× above baseline. Possible amplification or C2 beacon.',
      risk:'HIGH' },
    { type:'ROGUE_AP',    icon:'📡', title:'Rogue Access Point',
      desc:'Unknown AP with unregistered BSSID AA:BB:CC:DD:EE:FF broadcasting on Channel 6.',
      risk:'HIGH' },
    { type:'TRAFFIC_SPIKE', icon:'📈', title:'Abnormal Traffic Spike',
      desc:'Traffic volume increased 400% at 14:23. Possible data exfiltration or DDoS amplification.',
      risk:'MEDIUM' },
    { type:'OPEN_NETWORK',  icon:'🔓', title:'Open Unencrypted Networks',
      desc:'2 open networks detected — all traffic transmitted in plaintext, trivially interceptable.',
      risk:'LOW' },
    { type:'CORRELATED',   icon:'⚠️', title:'Combined Attack Pattern',
      desc:'Rogue AP + elevated traffic spike: strong indicator of active man-in-the-middle intrusion.',
      risk:'CRITICAL' },
    { type:'ICMP_FLOOD',   icon:'💥', title:'ICMP Flood Attack',
      desc:'2,847 ICMP packets/sec from 192.168.2.100 — characteristics of a ping flood or Smurf attack.',
      risk:'MEDIUM' },
    { type:'DEVICE_SURGE', icon:'📱', title:'Device Count Surge',
      desc:'67 new devices appeared within 10 minutes — consistent with unauthorized network access.',
      risk:'MEDIUM' },
    { type:'MALWARE',      icon:'🦠', title:'Malware C2 Pattern',
      desc:'High DNS volume from multiple devices matches command-and-control beacon interval signatures.',
      risk:'CRITICAL' },
  ]

  // Deterministically pick 5-9 alerts
  const count = 5 + Math.floor(rng() * 5)
  return pool.slice(0, count).map((a, i) => ({
    ...a,
    id:           i + 1,
    timestamp:    new Date(Date.now() - Math.floor(rng() * 3600000)).toLocaleTimeString(),
    acknowledged: false,
  }))
}

function buildPcapAnomalies(rng) {
  return {
    trafficSpike: { detected: rng() > 0.4, count: 1 + Math.floor(rng()*3), packets: 3000 + Math.floor(rng()*2000) },
    dnsFlood:     { detected: rng() > 0.45, queriesPerSecond: 80 + rng()*280 },
    icmpFlood:    { detected: rng() > 0.55, packetsPerSecond: 100 + rng()*600 },
    portScan:     { detected: rng() > 0.4,  portsScanned: 200 + Math.floor(rng()*600), sourceIp: `192.168.${1+Math.floor(rng()*3)}.47` },
  }
}

function buildKismetAnomalies(rng) {
  return {
    rogueAP:      { detected: rng() > 0.5, count: 1 + Math.floor(rng()*2) },
    evilTwin:     { detected: rng() > 0.55, ssid: 'CorpWiFi', bssidCount: 3 },
    openNetworks: { detected: true, count: 1 + Math.floor(rng()*3) },
    deviceSurge:  { detected: rng() > 0.5, deviceCount: 30 + Math.floor(rng()*50) },
  }
}

function buildInsights(rng) {
  return [
    { id:1, title:'Rogue AP + Traffic Spike → Active Rogue Attack',
      description:'A rogue AP coincides with abnormal traffic — consistent with MITM interception via a rogue wireless node funnelling victim traffic.',
      confidence: 87, sources:['Kismet','PCAP'], risk:'CRITICAL' },
    { id:2, title:'Port Scan + Unknown AP → Reconnaissance Phase',
      description:'Systematic port scanning from 192.168.1.47 correlates with an unregistered access point — attacker is mapping the internal network.',
      confidence: 73, sources:['PCAP','Kismet'], risk:'HIGH' },
    { id:3, title:'DNS Flood + Device Surge → Malware C2 Beaconing',
      description:'High-frequency DNS queries from multiple new devices matches command-and-control beacon intervals seen in botnet malware families.',
      confidence: 64, sources:['PCAP','Kismet'], risk:'HIGH' },
    { id:4, title:'Evil Twin + Open Network → Credential Harvest Risk',
      description:'Evil twin broadcasting alongside open networks maximises the attack surface for credential theft without any encryption barrier.',
      confidence: 91, sources:['Kismet'], risk:'CRITICAL' },
  ]
}

function buildTalkers(rng) {
  const ips = ['192.168.1.10','192.168.1.47','192.168.2.100',
               '10.0.0.5','172.16.0.8','192.168.1.1','192.168.1.254','10.10.10.10']
  return ips.map((ip, i) => ({
    ip,
    packets: 500 + Math.floor(rng() * 7500),
    bytes:   (500 + Math.floor(rng() * 7500)) * 512,
    protocol:['TCP','UDP','DNS','ICMP'][Math.floor(rng()*4)],
    anomaly: i === 1 || i === 2, // always same anomalous IPs for same seed
  }))
}
