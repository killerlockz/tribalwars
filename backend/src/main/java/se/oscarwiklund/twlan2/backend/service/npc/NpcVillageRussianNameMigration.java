package se.oscarwiklund.twlan2.backend.service.npc;

import se.oscarwiklund.twlan2.backend.domain.Account;
import se.oscarwiklund.twlan2.backend.domain.MigrationMark;
import se.oscarwiklund.twlan2.backend.domain.OwnerType;
import se.oscarwiklund.twlan2.backend.domain.World;
import se.oscarwiklund.twlan2.backend.domain.Village;
import se.oscarwiklund.twlan2.backend.repo.AccountRepository;
import se.oscarwiklund.twlan2.backend.repo.MigrationMarkRepository;
import se.oscarwiklund.twlan2.backend.repo.VillageRepository;
import se.oscarwiklund.twlan2.backend.repo.WorldRepository;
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

// One-time localization of generated village names. Player-chosen names are never changed;
// legacy owner defaults are translated, NPC conquests are renamed, and barbarian villages get the official label.
@Order(3)
@Component
public class NpcVillageRussianNameMigration implements CommandLineRunner {

    private static final Logger LOG = LoggerFactory.getLogger(NpcVillageRussianNameMigration.class);
    static final String MARK = "npc-village-names-ru-1";

    private final AccountRepository accounts;
    private final VillageRepository villages;
    private final WorldRepository worlds;
    private final MigrationMarkRepository marks;
    private final GameLock gameLock;

    public NpcVillageRussianNameMigration(AccountRepository accounts, VillageRepository villages, WorldRepository worlds,
                                          MigrationMarkRepository marks, GameLock gameLock) {
        this.accounts = accounts;
        this.villages = villages;
        this.worlds = worlds;
        this.marks = marks;
        this.gameLock = gameLock;
    }

    @Override
    @Transactional
    public void run(String... args) {
        gameLock.holdForTransaction();
        if (marks.existsById(MARK)) return;
        int renamed = 0;
        for (World world : worlds.findAll()) {
            if ("World 1".equals(world.getName())) world.setName("Мир 1");
            else if ("Speed 1".equals(world.getName())) world.setName("Скоростной мир 1");
        }
        for (Account owner : accounts.findAll()) {
            Map<Long, List<Village>> byWorld = villages.findByOwner(owner).stream()
                    .sorted(Comparator.comparing(Village::getId))
                    .collect(Collectors.groupingBy(v -> v.getWorld() == null ? -1L : v.getWorld().getId()));
            for (List<Village> owned : byWorld.values()) {
                Set<String> inUse = owned.stream().map(Village::getName)
                        .collect(Collectors.toCollection(HashSet::new));
                for (Village village : owned) {
                    if (village.getOwnerType() == OwnerType.PLAYER
                            && ("Abandoned Camp".equals(village.getName()) || "Заброшенный лагерь".equals(village.getName()))) {
                        village.setName("Деревня варваров");
                        villages.save(village);
                        renamed++;
                        continue;
                    }
                    boolean alreadyLocalized = NpcVillageNames.isRussianOwnName(owner, village.getName());
                    boolean ownLegacyDefault = NpcVillageNames.isLegacyOwnName(owner, village.getName());
                    boolean npcConquestDefault = owner.isNpc() && NpcVillageNames.isDefaultName(village.getName());
                    if (alreadyLocalized || (!ownLegacyDefault && !npcConquestDefault)) continue;
                    String name = NpcVillageNames.nextFor(owner, inUse);
                    inUse.add(name);
                    village.setName(name);
                    villages.save(village);
                    renamed++;
                }
            }
        }
        for (Village village : villages.findAll()) {
            if (village.getOwnerType() == OwnerType.BARBARIAN
                    && ("Abandoned Camp".equals(village.getName()) || "Заброшенный лагерь".equals(village.getName()))) {
                village.setName("Деревня варваров");
                villages.save(village);
                renamed++;
            }
        }
        marks.save(new MigrationMark(MARK));
        if (renamed > 0) LOG.info("Localized {} generated village names", renamed);
    }
}
