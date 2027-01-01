package se.oscarwiklund.twlan2.backend.service.npc;

import se.oscarwiklund.twlan2.backend.domain.Account;
import se.oscarwiklund.twlan2.backend.domain.MigrationMark;
import se.oscarwiklund.twlan2.backend.domain.Village;
import se.oscarwiklund.twlan2.backend.repo.AccountRepository;
import se.oscarwiklund.twlan2.backend.repo.MigrationMarkRepository;
import se.oscarwiklund.twlan2.backend.repo.VillageRepository;
import se.oscarwiklund.twlan2.backend.service.GameLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

// One-time localization of generated NPC village names. Player-chosen names are never changed;
// old "<player>'s village" names and abandoned camps are replaced with the Russian default.
@Order(3)
@Component
public class NpcVillageRussianNameMigration implements CommandLineRunner {

    private static final Logger LOG = LoggerFactory.getLogger(NpcVillageRussianNameMigration.class);
    static final String MARK = "npc-village-names-ru-1";

    private final AccountRepository accounts;
    private final VillageRepository villages;
    private final MigrationMarkRepository marks;
    private final GameLock gameLock;

    public NpcVillageRussianNameMigration(AccountRepository accounts, VillageRepository villages,
                                          MigrationMarkRepository marks, GameLock gameLock) {
        this.accounts = accounts;
        this.villages = villages;
        this.marks = marks;
        this.gameLock = gameLock;
    }

    @Override
    @Transactional
    public void run(String... args) {
        gameLock.holdForTransaction();
        if (marks.existsById(MARK)) return;
        int renamed = 0;
        for (Account npc : accounts.findByNpc(true)) {
            Map<Long, List<Village>> byWorld = villages.findByOwner(npc).stream()
                    .sorted(Comparator.comparing(Village::getId))
                    .collect(Collectors.groupingBy(v -> v.getWorld() == null ? -1L : v.getWorld().getId()));
            for (List<Village> owned : byWorld.values()) {
                Set<String> inUse = owned.stream().map(Village::getName)
                        .collect(Collectors.toCollection(HashSet::new));
                for (Village village : owned) {
                    if (NpcVillageNames.isRussianOwnName(npc, village.getName())
                            || !NpcVillageNames.isDefaultName(village.getName())) continue;
                    String name = NpcVillageNames.nextFor(npc, inUse);
                    inUse.add(name);
                    village.setName(name);
                    villages.save(village);
                    renamed++;
                }
            }
        }
        marks.save(new MigrationMark(MARK));
        if (renamed > 0) LOG.info("Localized {} generated NPC village names", renamed);
    }
}
