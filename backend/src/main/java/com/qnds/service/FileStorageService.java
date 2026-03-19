package com.qnds.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.nio.file.*;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(FileStorageService.class);

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    private Path baseDir;

    @PostConstruct
    public void init() throws IOException {
        baseDir = Paths.get(uploadDir).toAbsolutePath();
        Files.createDirectories(baseDir);
        log.info("Upload directory initialized: {}", baseDir);
    }

    public Path store(MultipartFile file, String analysisId, String suffix) throws IOException {
        String originalName = file.getOriginalFilename();
        String safeName = analysisId + "_" + suffix + getExtension(originalName);
        Path destination = baseDir.resolve(safeName).normalize();

        // Security: ensure the destination is within baseDir
        if (!destination.startsWith(baseDir)) {
            throw new SecurityException("Path traversal attempt detected: " + safeName);
        }

        Files.copy(file.getInputStream(), destination, StandardCopyOption.REPLACE_EXISTING);
        log.info("Stored file: {} ({} bytes)", safeName, file.getSize());
        return destination;
    }

    public void cleanup(String analysisId) {
        try (var stream = Files.list(baseDir)) {
            stream.filter(p -> p.getFileName().toString().startsWith(analysisId))
                  .forEach(p -> {
                      try { Files.deleteIfExists(p); }
                      catch (IOException e) { log.warn("Could not delete {}: {}", p, e.getMessage()); }
                  });
        } catch (IOException e) {
            log.warn("Cleanup failed for analysis {}: {}", analysisId, e.getMessage());
        }
    }

    private String getExtension(String filename) {
        if (filename == null) return "";
        int dot = filename.lastIndexOf('.');
        return dot >= 0 ? filename.substring(dot) : "";
    }
}
