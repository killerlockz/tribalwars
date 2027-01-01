package se.oscarwiklund.twlan2.backend.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.env.MockEnvironment;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.util.zip.ZipOutputStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class BackupRestoreTest {

    @TempDir Path tmp;

    @Test
    void pendingRestoreReplacesTheSaveBeforeTheApplicationOpensIt() throws Exception {
        Path sourceBase = tmp.resolve("source/twlan2");
        Files.createDirectories(sourceBase.getParent());
        Path backupDir = tmp.resolve("backups");
        Files.createDirectories(backupDir);
        Path backup = backupDir.resolve("twlan-20270101-120000.zip");

        try (var c = DriverManager.getConnection("jdbc:h2:file:" + sourceBase, "sa", "")) {
            c.createStatement().execute("CREATE TABLE game_state (state_value INT)");
            c.createStatement().execute("INSERT INTO game_state VALUES (42)");
            c.createStatement().execute("BACKUP TO '" + backup.toAbsolutePath().toString().replace("'", "''") + "'");
        }

        Path targetBase = tmp.resolve("target/twlan2");
        Files.createDirectories(targetBase.getParent());
        try (var c = DriverManager.getConnection("jdbc:h2:file:" + targetBase, "sa", "")) {
            c.createStatement().execute("CREATE TABLE game_state (state_value INT)");
            c.createStatement().execute("INSERT INTO game_state VALUES (7)");
        }

        Files.writeString(backupDir.resolve("restore-pending"), backup.getFileName().toString());
        var env = new MockEnvironment()
                .withProperty("spring.datasource.url", "jdbc:h2:file:" + targetBase)
                .withProperty("spring.datasource.username", "sa")
                .withProperty("spring.datasource.password", "")
                .withProperty("game.backup-dir", backupDir.toString());

        BackupService.applyPendingRestore(env);

        try (var c = DriverManager.getConnection("jdbc:h2:file:" + targetBase, "sa", "");
             var rs = c.createStatement().executeQuery("SELECT state_value FROM game_state")) {
            rs.next();
            assertEquals(42, rs.getInt(1));
        }
        assertFalse(Files.exists(backupDir.resolve("restore-pending")));
    }

    @Test
    void backupWithoutDatabaseFileDoesNotReplaceTheCurrentSave() throws Exception {
        Path backupDir = tmp.resolve("backups");
        Files.createDirectories(backupDir);
        Path backup = backupDir.resolve("twlan-20270101-120001.zip");
        try (var zip = new ZipOutputStream(Files.newOutputStream(backup))) {
            // A valid but empty archive must not be accepted as a database backup.
        }

        Path targetBase = tmp.resolve("target/twlan2");
        Files.createDirectories(targetBase.getParent());
        try (var c = DriverManager.getConnection("jdbc:h2:file:" + targetBase, "sa", "")) {
            c.createStatement().execute("CREATE TABLE game_state (state_value INT)");
            c.createStatement().execute("INSERT INTO game_state VALUES (7)");
        }

        Files.writeString(backupDir.resolve("restore-pending"), backup.getFileName().toString());
        var env = new MockEnvironment()
                .withProperty("spring.datasource.url", "jdbc:h2:file:" + targetBase)
                .withProperty("spring.datasource.username", "sa")
                .withProperty("spring.datasource.password", "")
                .withProperty("game.backup-dir", backupDir.toString());

        BackupService.applyPendingRestore(env);

        try (var c = DriverManager.getConnection("jdbc:h2:file:" + targetBase, "sa", "");
             var rs = c.createStatement().executeQuery("SELECT state_value FROM game_state")) {
            rs.next();
            assertEquals(7, rs.getInt(1));
        }
        assertFalse(Files.exists(backupDir.resolve("restore-pending")));
    }
}
