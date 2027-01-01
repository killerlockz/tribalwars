package se.oscarwiklund.twlan2.backend.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import se.oscarwiklund.twlan2.backend.domain.Account;
import se.oscarwiklund.twlan2.backend.domain.UnitType;
import se.oscarwiklund.twlan2.backend.repo.AccountRepository;
import se.oscarwiklund.twlan2.backend.domain.Village;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class ResearchSystemOffTest {

    @Autowired WorldService worlds;
    @Autowired ResearchService research;
    @Autowired AccountRepository accounts;

    @Test
    void disabledResearchCannotCreatePaidResearchOrders() {
        var world = worlds.createWorld("research-off-test", 1);
        world.getSettings().put("researchSystem", "off");
        var account = new Account();
        account.setUsername("researchoff" + System.nanoTime() % 100000);
        account.setPasswordHash("x");
        accounts.save(account);
        Village village = worlds.joinWorld(world, account);

        double wood = village.getWood();
        double clay = village.getClay();
        double iron = village.getIron();

        assertTrue(research.isResearched(village, UnitType.AXE));
        assertThrows(ResearchService.ResearchException.class, () -> research.start(village, UnitType.AXE));
        assertTrue(research.queueOf(village).isEmpty());
        assertEquals(wood, village.getWood());
        assertEquals(clay, village.getClay());
        assertEquals(iron, village.getIron());
    }
}
