package com.qnds.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class AnalysisResult {

    private String analysisId;
    private Instant analysisTime;
    private SummaryStats summary;
    private List<TrafficDataPoint> trafficData;
    private List<ProtocolStat> protocolDistribution;
    private List<AccessPoint> accessPoints;
    private List<SecurityAlert> alerts;
    private PcapAnomalies pcapAnomalies;
    private KismetAnomalies kismetAnomalies;
    private List<CorrelationInsight> correlationInsights;
    private List<TopTalker> topTalkers;

    // ---- Nested types ----

    public static class SummaryStats {
        public long totalPackets;
        public int totalAccessPoints;
        public int alertsCount;
        public int riskScore;
        public String analysisTime;
        public String pcapFile;
        public String kismetFile;
    }

    public static class TrafficDataPoint {
        public String time;
        public long packets;
        public int anomalies;
    }

    public static class ProtocolStat {
        public String name;
        public int value;
        public String color;
    }

    public static class AccessPoint {
        public int id;
        public String ssid;
        public String bssid;
        public int channel;
        public String encryption;
        public int signal;
        public int clients;
        public String deviceType;
        public String anomaly;
        public String firstSeen;
        public String manufacturer;
    }

    public static class SecurityAlert {
        public int id;
        public String type;
        public String title;
        public String desc;
        public String risk;   // LOW | MEDIUM | HIGH | CRITICAL
        public String icon;
        public String timestamp;
        public boolean acknowledged;
    }

    public static class PcapAnomalies {
        public AnomalyFlag trafficSpike;
        public AnomalyFlag dnsFlood;
        public AnomalyFlag icmpFlood;
        public PortScanInfo portScan;

        public static class AnomalyFlag {
            public boolean detected;
            public int count;
            public long packets;
            public double queriesPerSecond;
            public double packetsPerSecond;
        }

        public static class PortScanInfo {
            public boolean detected;
            public int portsScanned;
            public String sourceIp;
        }
    }

    public static class KismetAnomalies {
        public AnomalyFlag rogueAP;
        public EvilTwinInfo evilTwin;
        public AnomalyFlag openNetworks;
        public AnomalyFlag deviceSurge;

        public static class AnomalyFlag {
            public boolean detected;
            public int count;
            public int deviceCount;
        }

        public static class EvilTwinInfo {
            public boolean detected;
            public String ssid;
            public int bssidCount;
        }
    }

    public static class CorrelationInsight {
        public int id;
        public String title;
        public String description;
        public int confidence;
        public List<String> sources;
        public String risk;
    }

    public static class TopTalker {
        public String ip;
        public long packets;
        public long bytes;
        public String protocol;
        public boolean anomaly;
    }

    // ---- Getters / Setters ----

    public String getAnalysisId() { return analysisId; }
    public void setAnalysisId(String v) { analysisId = v; }

    public Instant getAnalysisTime() { return analysisTime; }
    public void setAnalysisTime(Instant v) { analysisTime = v; }

    public SummaryStats getSummary() { return summary; }
    public void setSummary(SummaryStats v) { summary = v; }

    public List<TrafficDataPoint> getTrafficData() { return trafficData; }
    public void setTrafficData(List<TrafficDataPoint> v) { trafficData = v; }

    public List<ProtocolStat> getProtocolDistribution() { return protocolDistribution; }
    public void setProtocolDistribution(List<ProtocolStat> v) { protocolDistribution = v; }

    public List<AccessPoint> getAccessPoints() { return accessPoints; }
    public void setAccessPoints(List<AccessPoint> v) { accessPoints = v; }

    public List<SecurityAlert> getAlerts() { return alerts; }
    public void setAlerts(List<SecurityAlert> v) { alerts = v; }

    public PcapAnomalies getPcapAnomalies() { return pcapAnomalies; }
    public void setPcapAnomalies(PcapAnomalies v) { pcapAnomalies = v; }

    public KismetAnomalies getKismetAnomalies() { return kismetAnomalies; }
    public void setKismetAnomalies(KismetAnomalies v) { kismetAnomalies = v; }

    public List<CorrelationInsight> getCorrelationInsights() { return correlationInsights; }
    public void setCorrelationInsights(List<CorrelationInsight> v) { correlationInsights = v; }

    public List<TopTalker> getTopTalkers() { return topTalkers; }
    public void setTopTalkers(List<TopTalker> v) { topTalkers = v; }
}
