package com.spendwise;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

@SpringBootApplication
public class SpendWiseApplication {

    private static final Logger log = LoggerFactory.getLogger(SpendWiseApplication.class);

    public static void main(String[] args) {
        ensureDataDirectoryExists();
        SpringApplication.run(SpendWiseApplication.class, args);
    }

    private static void ensureDataDirectoryExists() {
        try {
            Files.createDirectories(Path.of("./data"));
        } catch (IOException ex) {
            log.warn("Could not pre-create ./data directory: {}", ex.getMessage());
        }
    }
}
