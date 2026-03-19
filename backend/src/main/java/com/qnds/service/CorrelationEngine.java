package com.qnds.service;

import com.qnds.model.AnalysisResult.*;
import com.qnds.service.KismetAnalysisService.KismetAnalysisData;
import com.qnds.service.PcapAnalysisService.PcapAnalysisData;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

/**
 * Correlation Engine — fuses PCAP + Kismet findings into compound threat intelligence.
 *
 * Rules:
 *   R1: Rogue AP + High Traffic         → Active Rogue Attack        (CRITICAL)
 *   R2: Device Surge + Traffic Spike    → Network Intrusion           (CRITICAL)
 *   R3: Port Scan + Unknown/Rogue AP    → Reconnaissance Phase        (HIGH)
 *   R4: High DNS + Multiple Devices     → Malware C2 Beacon Pattern  (HIGH)
 *   R5: Evil Twin                        → MITM Impersonation         (HIGH)
 *   R6: Open Network + Port Scan        → Easy Target Exploitation    (MEDIUM)
 *   R7: ICMP Flood + Traffic Spike      → Denial of Service           (HIGH)
 */
@Service
public class CorrelationEngine {

    private static final Logger log = LoggerFactory.getLogger(CorrelationEngine.class);

    public List<CorrelationInsight> correlate(PcapAnalysisData pcap, KismetAnalysisData kismet) {
        List<CorrelationInsight> insights = new ArrayList<>();
        int id = 1;

        // R1: Rogue AP + High Traffic → Active Rogue Attack
        if (kismet != null && kismet.rogueAPDetected && pcap != null && pcap.trafficSpikeDetected) {
            CorrelationInsight insight = new CorrelationInsight();
            insight.id = id++;
            insight.title = "Rogue AP + High Traffic → Active Rogue Attack";
            insight.description = String.format(
                "A rogue access point (%d detected) is operating simultaneously with an abnormal traffic spike. " +
                "This pattern is consistent with an attacker performing man-in-the-middle interception, " +
                "funneling victim traffic through the rogue AP for credential harvesting.",
                kismet.rogueAPCount);
            insight.confidence = 87;
            insight.sources = List.of("Kismet", "PCAP");
            insight.risk = "CRITICAL";
            insights.add(insight);
            log.warn("[CORRELATION R1] Rogue AP + Traffic Spike — CRITICAL");
        }

        // R2: Device Surge + Traffic Spike → Network Intrusion
        if (kismet != null && kismet.deviceSurgeDetected && pcap != null && pcap.trafficSpikeDetected) {
            CorrelationInsight insight = new CorrelationInsight();
            insight.id = id++;
            insight.title = "Device Surge + Traffic Spike → Network Intrusion";
            insight.description = String.format(
                "A sudden surge of %d devices appeared on the network coinciding with abnormal traffic volume. " +
                "This pattern strongly suggests unauthorized network access — possibly a botnet activation " +
                "or coordinated intrusion targeting multiple endpoints simultaneously.",
                kismet.deviceSurgeCount);
            insight.confidence = 91;
            insight.sources = List.of("Kismet", "PCAP");
            insight.risk = "CRITICAL";
            insights.add(insight);
            log.warn("[CORRELATION R2] Device Surge + Traffic Spike — CRITICAL");
        }

        // R3: Port Scan + Rogue/Unknown AP → Reconnaissance Phase
        if (pcap != null && pcap.portScanDetected && kismet != null && kismet.rogueAPDetected) {
            CorrelationInsight insight = new CorrelationInsight();
            insight.id = id++;
            insight.title = "Port Scan + Unknown AP → Reconnaissance Phase";
            insight.description = String.format(
                "Systematic port scanning from %s (%d ports) correlates with the presence of an unregistered " +
                "access point. This two-stage pattern is characteristic of an attacker who gained initial " +
                "access via the rogue AP and is now mapping the internal network topology.",
                pcap.portScanSourceIp != null ? pcap.portScanSourceIp : "unknown host",
                pcap.portScanCount);
            insight.confidence = 73;
            insight.sources = List.of("PCAP", "Kismet");
            insight.risk = "HIGH";
            insights.add(insight);
            log.warn("[CORRELATION R3] Port Scan + Rogue AP — HIGH");
        }

        // R4: High DNS + Multiple Devices → Malware C2 Pattern
        if (pcap != null && pcap.dnsFloodDetected && kismet != null && kismet.deviceSurgeCount > 20) {
            CorrelationInsight insight = new CorrelationInsight();
            insight.id = id++;
            insight.title = "DNS Flood + Multiple Devices → Malware C2 Beacon Pattern";
            insight.description = String.format(
                "High-frequency DNS queries (%.0f req/sec) originating from %d devices matches the beacon " +
                "interval pattern of command-and-control malware. Infected hosts are likely performing " +
                "DNS-based C2 communication to a remote attacker infrastructure.",
                pcap.dnsQueriesPerSecond, kismet.deviceSurgeCount);
            insight.confidence = 64;
            insight.sources = List.of("PCAP", "Kismet");
            insight.risk = "HIGH";
            insights.add(insight);
            log.warn("[CORRELATION R4] DNS Flood + Device Surge — HIGH");
        }

        // R5: Evil Twin → MITM Impersonation
        if (kismet != null && kismet.evilTwinDetected) {
            CorrelationInsight insight = new CorrelationInsight();
            insight.id = id++;
            insight.title = "Evil Twin AP → Active MITM Impersonation";
            insight.description = String.format(
                "SSID '%s' is being broadcast from %d different BSSIDs. An attacker is impersonating " +
                "the legitimate network to intercept credentials and session tokens from users who " +
                "connect to the rogue copy. All traffic on the evil twin AP is unprotected.",
                kismet.evilTwinSsid, kismet.evilTwinBssidCount);
            insight.confidence = 95;
            insight.sources = List.of("Kismet");
            insight.risk = "HIGH";
            insights.add(insight);
            log.warn("[CORRELATION R5] Evil Twin '{}' with {} BSSIDs — HIGH", kismet.evilTwinSsid, kismet.evilTwinBssidCount);
        }

        // R6: Open Network + Port Scan → Easy Target Exploitation
        if (kismet != null && !kismet.openNetworks.isEmpty() && pcap != null && pcap.portScanDetected) {
            CorrelationInsight insight = new CorrelationInsight();
            insight.id = id++;
            insight.title = "Open Network + Port Scan → Easy-Target Exploitation";
            insight.description = String.format(
                "%d open (unencrypted) network(s) detected combined with active port scanning from %s. " +
                "Attackers connected to open APs face no encryption barrier and can directly exploit " +
                "discovered open ports without any additional credential theft.",
                kismet.openNetworks.size(),
                pcap.portScanSourceIp != null ? pcap.portScanSourceIp : "an internal host");
            insight.confidence = 68;
            insight.sources = List.of("Kismet", "PCAP");
            insight.risk = "MEDIUM";
            insights.add(insight);
            log.warn("[CORRELATION R6] Open Network + Port Scan — MEDIUM");
        }

        // R7: ICMP Flood + Traffic Spike → Denial of Service
        if (pcap != null && pcap.icmpFloodDetected && pcap.trafficSpikeDetected) {
            CorrelationInsight insight = new CorrelationInsight();
            insight.id = id++;
            insight.title = "ICMP Flood + Traffic Spike → Denial-of-Service Attack";
            insight.description = String.format(
                "ICMP flood (%.0f packets/sec) coincides with overall traffic spike, indicating an active " +
                "denial-of-service attack. The volume suggests a distributed origin (DDoS) or " +
                "amplification attack targeting local infrastructure.",
                pcap.icmpPacketsPerSecond);
            insight.confidence = 82;
            insight.sources = List.of("PCAP");
            insight.risk = "HIGH";
            insights.add(insight);
            log.warn("[CORRELATION R7] ICMP Flood + Traffic Spike — HIGH");
        }

        // Standalone PCAP-only if no kismet
        if (kismet == null && pcap != null) {
            if (pcap.portScanDetected) {
                CorrelationInsight insight = new CorrelationInsight();
                insight.id = id++;
                insight.title = "Port Scan Detected → Internal Reconnaissance";
                insight.description = String.format(
                    "Source %s scanned %d distinct ports. This is consistent with automated " +
                    "network mapping tools (Nmap, Masscan). No Kismet data available to correlate " +
                    "with wireless activity.",
                    pcap.portScanSourceIp != null ? pcap.portScanSourceIp : "unknown",
                    pcap.portScanCount);
                insight.confidence = 80;
                insight.sources = List.of("PCAP");
                insight.risk = "MEDIUM";
                insights.add(insight);
            }
        }

        log.info("Correlation complete: {} insights generated", insights.size());
        return insights;
    }
}
