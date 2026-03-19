package com.qnds.controller;

import com.qnds.model.AnalysisResult;
import com.qnds.model.UploadResponse;
import com.qnds.service.AnalysisOrchestrator;
import com.qnds.service.FileStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * REST Controller for the QNDS API.
 *
 * Endpoints:
 *   POST /upload     — Upload .pcap and/or .kismet files
 *   POST /analyze    — Run analysis on uploaded files
 *   GET  /results    — Poll results by analysisId
 *   GET  /health     — Health check
 */
@RestController
@RequestMapping("/")
public class AnalysisController {

    private static final Logger log = LoggerFactory.getLogger(AnalysisController.class);

    @Autowired private FileStorageService fileStorage;
    @Autowired private AnalysisOrchestrator orchestrator;

    // In-memory store: analysisId → {pcapPath, kismetPath, pcapName, kismetName, result}
    private final ConcurrentHashMap<String, AnalysisSession> sessions = new ConcurrentHashMap<>();

    // -------------------------------------------------------------------------
    // POST /upload
    // -------------------------------------------------------------------------

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> upload(
            @RequestParam(value = "pcapFile",   required = false) MultipartFile pcapFile,
            @RequestParam(value = "kismetFile", required = false) MultipartFile kismetFile) {

        if (pcapFile == null && kismetFile == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "No files provided"));
        }

        String analysisId = UUID.randomUUID().toString();
        AnalysisSession session = new AnalysisSession(analysisId);

        try {
            if (pcapFile != null && !pcapFile.isEmpty()) {
                validateFileType(pcapFile, ".pcap", ".pcapng");
                session.pcapPath = fileStorage.store(pcapFile, analysisId, "pcap");
                session.pcapName = pcapFile.getOriginalFilename();
                log.info("[{}] Uploaded PCAP: {}", analysisId, session.pcapName);
            }

            if (kismetFile != null && !kismetFile.isEmpty()) {
                validateFileType(kismetFile, ".kismet");
                session.kismetPath = fileStorage.store(kismetFile, analysisId, "kismet");
                session.kismetName = kismetFile.getOriginalFilename();
                log.info("[{}] Uploaded Kismet: {}", analysisId, session.kismetName);
            }

            sessions.put(analysisId, session);

            return ResponseEntity.ok(new UploadResponse(analysisId, session.pcapName, session.kismetName));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Upload failed", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Upload failed: " + e.getMessage()));
        }
    }

    // -------------------------------------------------------------------------
    // POST /analyze
    // -------------------------------------------------------------------------

    @PostMapping("/analyze")
    public ResponseEntity<?> analyze(@RequestBody Map<String, String> body) {
        String analysisId = body.get("analysisId");

        if (analysisId == null || analysisId.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "analysisId is required"));
        }

        AnalysisSession session = sessions.get(analysisId);
        if (session == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Session not found. Please upload files first."));
        }

        if (session.result != null) {
            log.info("[{}] Returning cached result", analysisId);
            return ResponseEntity.ok(session.result);
        }

        try {
            log.info("[{}] Running analysis...", analysisId);
            AnalysisResult result = orchestrator.runAnalysis(
                    analysisId,
                    session.pcapPath,
                    session.kismetPath,
                    session.pcapName,
                    session.kismetName
            );

            session.result = result;

            // Schedule cleanup after 30 minutes
            scheduleCleanup(analysisId, 30 * 60 * 1000L);

            return ResponseEntity.ok(result);

        } catch (Exception e) {
            log.error("[{}] Analysis failed", analysisId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Analysis failed: " + e.getMessage()));
        }
    }

    // -------------------------------------------------------------------------
    // GET /results
    // -------------------------------------------------------------------------

    @GetMapping("/results")
    public ResponseEntity<?> getResults(@RequestParam String analysisId) {
        AnalysisSession session = sessions.get(analysisId);
        if (session == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "No results found for analysisId: " + analysisId));
        }
        if (session.result == null) {
            return ResponseEntity.status(HttpStatus.ACCEPTED)
                    .body(Map.of("status", "pending", "message", "Analysis not yet complete"));
        }
        return ResponseEntity.ok(session.result);
    }

    // -------------------------------------------------------------------------
    // GET /health
    // -------------------------------------------------------------------------

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "Quidditch Network Defense System",
                "version", "1.0.0",
                "activeSessions", sessions.size()
        ));
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private void validateFileType(MultipartFile file, String... allowedExtensions) {
        String name = file.getOriginalFilename();
        if (name == null) throw new IllegalArgumentException("File has no name");

        String lower = name.toLowerCase();
        for (String ext : allowedExtensions) {
            if (lower.endsWith(ext)) return;
        }
        throw new IllegalArgumentException(
            "Invalid file type: " + name + ". Allowed: " + String.join(", ", allowedExtensions));
    }

    private void scheduleCleanup(String analysisId, long delayMs) {
        Thread.ofVirtual().start(() -> {
            try {
                Thread.sleep(delayMs);
                sessions.remove(analysisId);
                fileStorage.cleanup(analysisId);
                log.info("[{}] Session cleaned up", analysisId);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
    }

    // -------------------------------------------------------------------------
    // Session container
    // -------------------------------------------------------------------------

    private static class AnalysisSession {
        final String analysisId;
        Path pcapPath;
        Path kismetPath;
        String pcapName;
        String kismetName;
        AnalysisResult result;

        AnalysisSession(String id) { this.analysisId = id; }
    }
}
