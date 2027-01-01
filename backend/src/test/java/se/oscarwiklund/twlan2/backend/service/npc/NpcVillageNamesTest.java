package se.oscarwiklund.twlan2.backend.service.npc;

import org.junit.jupiter.api.Test;
import se.oscarwiklund.twlan2.backend.domain.Account;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class NpcVillageNamesTest {

    @Test
    void generatesRussianUniqueNamesWithinTheOriginalLimit() {
        Account npc = new Account();
        npc.setUsername("Aldric");
        String first = NpcVillageNames.nextFor(npc, Set.of());
        String second = NpcVillageNames.nextFor(npc, Set.of(first));

        assertEquals("Деревня Aldric", first);
        assertEquals("Деревня Aldric 2", second);
        assertTrue(first.length() <= NpcVillageNames.MAX_LENGTH);
        assertTrue(second.length() <= NpcVillageNames.MAX_LENGTH);
        assertTrue(NpcVillageNames.isRussianOwnName(npc, second));
        assertTrue(NpcVillageNames.isOwnName(npc, second));
        assertTrue(NpcVillageNames.isDefaultName(first));
    }

    @Test
    void recognisesLegacyNamesWithoutTreatingPlayerNamesAsDefaults() {
        Account npc = new Account();
        npc.setUsername("Aldric");

        assertTrue(NpcVillageNames.isOwnName(npc, "Aldric's village"));
        assertTrue(NpcVillageNames.isDefaultName("Aldric's village 2"));
        assertTrue(NpcVillageNames.isDefaultName("Abandoned Camp"));
        assertTrue(NpcVillageNames.isDefaultName("Заброшенный лагерь"));
        assertTrue(NpcVillageNames.isDefaultName("Деревня варваров"));
        assertFalse(NpcVillageNames.isDefaultName("Старая крепость"));
    }

    @Test
    void truncatesLongNpcNamesWithoutBreakingOwnershipDetection() {
        Account npc = new Account();
        npc.setUsername("VeryLongNpcUsernameThatExceedsTheVillageNameLimit");
        String name = NpcVillageNames.numbered(npc.getUsername(), 3);

        assertTrue(name.length() <= NpcVillageNames.MAX_LENGTH);
        assertTrue(NpcVillageNames.isRussianOwnName(npc, name));
    }
}
