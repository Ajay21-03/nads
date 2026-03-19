package com.qnds.service;

import com.qnds.model.AnalysisResult.AccessPoint;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.nio.file.Path;
import java.sql.*;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Kismet SQLite Analysis Service.
 *
 * Kismet stores data in SQLite3 with the following key tables:
 *   - devices       : All detected devices (APs, clients, etc.)
 *   - packets       : Raw packet metadata
 *   - datasources   : Capture interfaces
 *
 * Device JSON blob (kismet_device_base_key / json column) contains:
 *   dot11.device → dot11.ssidrecord.ssid, dot11.bssid, dot11.channel, etc.
 *
 * This service reads these tables and detects wireless anomalies.
 */
@Service
public class KismetAnalysisService {

    private static final Logger log = LoggerFactory.getLogger(KismetAnalysisService.class);

    // -------------------------------------------------------------------------
    // Public entry point
    // -------------------------------------------------------------------------

    public KismetAnalysisData analyze(Path kismetFile) {
        log.info("Starting Kismet analysis for: {}", kismetFile.getFileName());

        try {
            return analyzeWithSQLite(kismetFile);
        } catch (Exception e) {
            log.warn("Kismet SQLite analysis failed ({}), falling back to simulation", e.getMessage());
            return simulateAnalysis(kismetFile.getFileName().toString());
        }
    }

    // -------------------------------------------------------------------------
    // SQLite-based analysis
    // -------------------------------------------------------------------------

    private KismetAnalysisData analyzeWithSQLite(Path kismetFile) throws Exception {
        String url = "jdbc:sqlite:" + kismetFile.toAbsolutePath();
        KismetAnalysisData data = new KismetAnalysisData();

        try (Connection conn = DriverManager.getConnection(url)) {
            log.info("Connected to Kismet SQLite database");

            // List available tables for compatibility with different Kismet versions
            Set<String> tables = getTableNames(conn);
            log.debug("Available tables: {}", tables);

            if (tables.contains("devices")) {
                extractDevices(conn, data);
            } else if (tables.contains("kismet_devices")) {
                extractDevicesLegacy(conn, data);
            }

            if (tables.contains("packets")) {
                extractPacketStats(conn, data);
            }
        }

        // Run anomaly detection on extracted data
        detectAnomalies(data);
        return data;
    }

    private Set<String> getTableNames(Connection conn) throws SQLException {
        Set<String> tables = new HashSet<>();
        try (ResultSet rs = conn.getMetaData().getTables(null, null, "%", new String[]{"TABLE"})) {
            while (rs.next()) {
                tables.add(rs.getString("TABLE_NAME").toLowerCase());
            }
        }
        return tables;
    }

    private void extractDevices(Connection conn, KismetAnalysisData data) throws SQLException {
        // Modern Kismet (2020+) schema
        String sql = """
            SELECT 
                device_key,
                phyname,
                devmac,
                strongest_signal,
                first_time,
                last_time,
                device
            FROM devices
            WHERE phyname = 'IEEE802.11'
            ORDER BY strongest_signal DESC
        """;

        try (PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            int id = 1;
            while (rs.next()) {
                AccessPoint ap = parseDeviceRow(rs, id++);
                if (ap != null) {
                    data.accessPoints.add(ap);
                }
            }
        } catch (SQLException e) {
            // Fallback: try without phyname filter
            extractDevicesBasic(conn, data);
        }
    }

    private void extractDevicesBasic(Connection conn, KismetAnalysisData data) throws SQLException {
        String sql = "SELECT device_key, phyname, devmac, strongest_signal, first_time, last_time, device FROM devices LIMIT 500";
        try (PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            int id = 1;
            while (rs.next()) {
                AccessPoint ap = parseDeviceRow(rs, id++);
                if (ap != null) data.accessPoints.add(ap);
            }
        }
    }

    private AccessPoint parseDeviceRow(ResultSet rs, int id) throws SQLException {
        AccessPoint ap = new AccessPoint();
        ap.id = id;
        ap.bssid = rs.getString("devmac");
        ap.signal = rs.getInt("strongest_signal");
        ap.firstSeen = Instant.ofEpochSecond(rs.getLong("first_time")).toString();

        // Parse JSON blob for detailed fields
        String deviceJson = rs.getString("device");
        if (deviceJson != null) {
            ap.ssid = extractJsonField(deviceJson, "dot11.ssidrecord.ssid",
                        extractJsonField(deviceJson, "kismet.device.base.name", "Unknown"));
            ap.channel = parseJsonInt(deviceJson, "dot11.channel", parseJsonInt(deviceJson, "kismet.device.base.channel", 0));
            ap.encryption = extractEncryption(deviceJson);
            ap.clients = parseJsonInt(deviceJson, "dot11.device.num_associated_clients", 0);
            ap.deviceType = extractJsonField(deviceJson, "kismet.device.base.type", "Access Point");
            ap.manufacturer = extractJsonField(deviceJson, "kismet.device.base.manuf", "Unknown");
        } else {
            ap.ssid = "Unknown";
            ap.channel = 0;
            ap.encryption = "UNKNOWN";
            ap.clients = 0;
            ap.deviceType = "Access Point";
            ap.manufacturer = "Unknown";
        }

        return ap;
    }

    private void extractDevicesLegacy(Connection conn, KismetAnalysisData data) throws SQLException {
        // Legacy Kismet schema
        String sql = "SELECT * FROM kismet_devices LIMIT 500";
        try (PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            ResultSetMetaData meta = rs.getMetaData();
            int id = 1;
            while (rs.next()) {
                AccessPoint ap = new AccessPoint();
                ap.id = id++;
                ap.bssid = getColumnSafe(rs, meta, "bssid", "mac", "devmac");
                ap.ssid = getColumnSafe(rs, meta, "ssid", "name", "manuf");
                ap.channel = parseIntSafe(getColumnSafe(rs, meta, "channel", "chan"));
                ap.signal = parseIntSafe(getColumnSafe(rs, meta, "signal_dbm", "signal", "strongest_signal"));
                ap.encryption = "WPA2";
                ap.clients = 0;
                ap.deviceType = "Access Point";
                ap.manufacturer = "Unknown";
                ap.firstSeen = Instant.now().toString();
                data.accessPoints.add(ap);
            }
        }
    }

    private void extractPacketStats(Connection conn, KismetAnalysisData data) throws SQLException {
        // Count total packets and distinct devices
        try (Statement st = conn.createStatement()) {
            ResultSet rs = st.executeQuery("SELECT COUNT(*) as cnt FROM packets");
            if (rs.next()) data.totalPackets = rs.getLong("cnt");
        } catch (SQLException e) {
            log.debug("Could not query packets table: {}", e.getMessage());
        }

        try (Statement st = conn.createStatement()) {
            ResultSet rs = st.executeQuery("SELECT COUNT(DISTINCT source_mac) as cnt FROM packets");
            if (rs.next()) data.uniqueDevices = rs.getInt("cnt");
        } catch (SQLException e) {
            data.uniqueDevices = data.accessPoints.size();
        }
    }

    // -------------------------------------------------------------------------
    // JSON field extraction (lightweight, no external lib needed)
    // -------------------------------------------------------------------------

    private String extractJsonField(String json, String key, String defaultVal) {
        if (json == null) return defaultVal;
        String search = "\"" + key + "\"";
        int idx = json.indexOf(search);
        if (idx < 0) return defaultVal;

        int colonIdx = json.indexOf(':', idx + search.length());
        if (colonIdx < 0) return defaultVal;

        // Skip whitespace
        int start = colonIdx + 1;
        while (start < json.length() && Character.isWhitespace(json.charAt(start))) start++;

        if (start >= json.length()) return defaultVal;

        if (json.charAt(start) == '"') {
            // String value
            int end = json.indexOf('"', start + 1);
            return end > start ? json.substring(start + 1, end) : defaultVal;
        }
        return defaultVal;
    }

    private String extractJsonField(String json, String key) {
        return extractJsonField(json, key, null);
    }

    private int parseJsonInt(String json, String key, int defaultVal) {
        if (json == null) return defaultVal;
        String search = "\"" + key + "\"";
        int idx = json.indexOf(search);
        if (idx < 0) return defaultVal;

        int colonIdx = json.indexOf(':', idx + search.length());
        if (colonIdx < 0) return defaultVal;

        int start = colonIdx + 1;
        while (start < json.length() && Character.isWhitespace(json.charAt(start))) start++;

        StringBuilder num = new StringBuilder();
        int i = start;
        if (i < json.length() && json.charAt(i) == '-') { num.append('-'); i++; }
        while (i < json.length() && Character.isDigit(json.charAt(i))) {
            num.append(json.charAt(i++));
        }
        try { return Integer.parseInt(num.toString()); } catch (NumberFormatException e) { return defaultVal; }
    }

    private String extractEncryption(String json) {
        if (json == null) return "UNKNOWN";
        if (json.contains("WPA3")) return "WPA3";
        if (json.contains("WPA2")) return "WPA2";
        if (json.contains("WPA")) return "WPA";
        if (json.contains("WEP")) return "WEP";
        if (json.contains("\"Open\"") || json.contains("open") || json.contains("\"None\"")) return "OPEN";
        return "WPA2";
    }

    private String getColumnSafe(ResultSet rs, ResultSetMetaData meta, String... colNames) {
        for (String col : colNames) {
            try {
                for (int i = 1; i <= meta.getColumnCount(); i++) {
                    if (meta.getColumnName(i).equalsIgnoreCase(col)) {
                        String val = rs.getString(i);
                        if (val != null && !val.isBlank()) return val;
                    }
                }
            } catch (SQLException ignored) {}
        }
        return "Unknown";
    }

    private int parseIntSafe(String val) {
        if (val == null || val.isBlank()) return 0;
        try { return Integer.parseInt(val.trim()); }
        catch (NumberFormatException e) { return 0; }
    }

    // -------------------------------------------------------------------------
    // Anomaly detection
    // -------------------------------------------------------------------------

    private void detectAnomalies(KismetAnalysisData data) {
        List<AccessPoint> aps = data.accessPoints;

        // --- Open networks ---
        data.openNetworks = aps.stream()
                .filter(ap -> "OPEN".equalsIgnoreCase(ap.encryption) || "NONE".equalsIgnoreCase(ap.encryption))
                .collect(Collectors.toList());
        for (AccessPoint ap : data.openNetworks) ap.anomaly = "OPEN_NETWORK";

        // --- Weak encryption (WEP) ---
        List<AccessPoint> wepAps = aps.stream()
                .filter(ap -> "WEP".equalsIgnoreCase(ap.encryption))
                .collect(Collectors.toList());
        for (AccessPoint ap : wepAps) if (ap.anomaly == null) ap.anomaly = "WEAK_ENCRYPTION";

        // --- Evil Twin detection: same SSID, multiple BSSIDs ---
        Map<String, List<AccessPoint>> bySsid = aps.stream()
                .filter(ap -> ap.ssid != null && !ap.ssid.isBlank() && !ap.ssid.equals("Unknown"))
                .collect(Collectors.groupingBy(ap -> ap.ssid));

        for (Map.Entry<String, List<AccessPoint>> entry : bySsid.entrySet()) {
            List<AccessPoint> group = entry.getValue();
            if (group.size() > 1) {
                data.evilTwinDetected = true;
                data.evilTwinSsid = entry.getKey();
                data.evilTwinBssidCount = group.size();
                for (AccessPoint ap : group) ap.anomaly = "EVIL_TWIN";
                log.warn("Evil Twin detected: SSID '{}' has {} BSSIDs", entry.getKey(), group.size());
            }
        }

        // --- Rogue AP: unknown manufacturer + high signal ---
        long rogueCount = aps.stream()
                .filter(ap -> ap.anomaly == null)
                .filter(ap -> "Unknown".equalsIgnoreCase(ap.manufacturer))
                .filter(ap -> ap.signal > -70)
                .peek(ap -> ap.anomaly = "ROGUE_AP")
                .count();
        data.rogueAPCount = (int) rogueCount;
        data.rogueAPDetected = rogueCount > 0;

        // --- Device surge: more than 30 unique devices ---
        data.deviceSurgeDetected = data.uniqueDevices > 30;
        data.deviceSurgeCount = data.uniqueDevices;

        log.info("Kismet anomalies — OpenNets:{}, EvilTwin:{}, RogueAP:{}, DeviceSurge:{}",
                data.openNetworks.size(), data.evilTwinDetected, data.rogueAPCount, data.deviceSurgeDetected);
    }

    // -------------------------------------------------------------------------
    // Simulation fallback
    // -------------------------------------------------------------------------

    private KismetAnalysisData simulateAnalysis(String filename) {
        log.info("Simulating Kismet analysis for: {}", filename);
        Random rng = new Random(filename.hashCode());
        KismetAnalysisData data = new KismetAnalysisData();
        data.totalPackets = 5000 + rng.nextInt(20000);
        data.uniqueDevices = 20 + rng.nextInt(60);

        String[][] apConfigs = {
            {"CorpWiFi",        "AA:BB:CC:11:22:33", "1",  "WPA2",          "-55", "12", "Cisco"},
            {"CorpWiFi",        "AA:BB:CC:44:55:66", "1",  "WPA2",          "-60", "8",  "Unknown"},  // evil twin
            {"CorpWiFi",        "AA:BB:CC:77:88:99", "1",  "WPA2",          "-65", "5",  "Unknown"},  // evil twin
            {"GuestNetwork",    "DD:EE:FF:11:22:33", "6",  "OPEN",          "-70", "4",  "Netgear"},
            {"IoT-Devices",     "11:22:33:44:55:66", "11", "WPA2",          "-58", "18", "TP-Link"},
            {"HP-Print-7A3B",   "22:33:44:55:66:77", "3",  "WPA3",          "-72", "2",  "HP"},
            {"NETGEAR_5G",      "33:44:55:66:77:88", "36", "WPA2",          "-68", "6",  "Netgear"},
            {"UNKNOWN_AP_01",   "FF:EE:DD:CC:BB:AA", "6",  "WPA",           "-50", "0",  "Unknown"},  // rogue
            {"FreePub-WiFi",    "AB:CD:EF:01:23:45", "11", "OPEN",          "-62", "9",  "Unknown"},  // rogue + open
            {"CorpGuest_2G",    "BC:DE:F0:12:34:56", "1",  "WPA2-Enterprise","-66","15", "Aruba"},
        };

        for (int i = 0; i < apConfigs.length; i++) {
            String[] cfg = apConfigs[i];
            AccessPoint ap = new AccessPoint();
            ap.id = i + 1;
            ap.ssid = cfg[0];
            ap.bssid = cfg[1];
            ap.channel = Integer.parseInt(cfg[2]);
            ap.encryption = cfg[3];
            ap.signal = Integer.parseInt(cfg[4]);
            ap.clients = Integer.parseInt(cfg[5]);
            ap.manufacturer = cfg[6];
            ap.deviceType = "Access Point";
            ap.firstSeen = Instant.now().minusSeconds(rng.nextInt(3600)).toString();
            data.accessPoints.add(ap);
        }

        detectAnomalies(data);
        return data;
    }

    // -------------------------------------------------------------------------
    // Public data container
    // -------------------------------------------------------------------------

    public static class KismetAnalysisData {
        public List<AccessPoint> accessPoints = new ArrayList<>();
        public long totalPackets;
        public int uniqueDevices;

        // Anomaly flags
        public boolean rogueAPDetected;
        public int rogueAPCount;
        public boolean evilTwinDetected;
        public String evilTwinSsid;
        public int evilTwinBssidCount;
        public List<AccessPoint> openNetworks = new ArrayList<>();
        public boolean deviceSurgeDetected;
        public int deviceSurgeCount;
    }
}
