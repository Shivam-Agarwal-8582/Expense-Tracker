package com.spendwise.config;

import com.spendwise.service.MigrationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

@Component
public class MigrationRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(MigrationRunner.class);

    private final MigrationService migrationService;
    private final String migrationFile;

    public MigrationRunner(
        MigrationService migrationService,
        @Value("${app.migration.file:}") String migrationFile
    ) {
        this.migrationService = migrationService;
        this.migrationFile = migrationFile;
    }

    @Override
    public void run(String... args) throws Exception {
        if (migrationFile == null || migrationFile.isBlank()) {
            return;
        }
        Path path = Path.of(migrationFile);
        if (!Files.exists(path)) {
            log.warn("Migration file not found at {}", path.toAbsolutePath());
            return;
        }
        String json = Files.readString(path);
        Map<String, Object> result = migrationService.importFromJson(json);
        log.info("MongoDB -> H2 Migration complete: {}", result);
    }
}
