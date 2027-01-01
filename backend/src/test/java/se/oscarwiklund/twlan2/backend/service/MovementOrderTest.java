package se.oscarwiklund.twlan2.backend.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import se.oscarwiklund.twlan2.backend.domain.*;
import se.oscarwiklund.twlan2.backend.repo.AccountRepository;
import se.oscarwiklund.twlan2.backend.repo.MovementRepository;
import se.oscarwiklund.twlan2.backend.repo.VillageRepository;
import se.oscarwiklund.twlan2.backend.repo.UnitStockRepository;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Commands that fall due in the same tick are resolved in arrival order, so a clear that lands
// just before its noblemen fights first. Same arrival time: the one sent first goes first.
@SpringBootTest
@Transactional
class MovementOrderTest {

    @Autowired WorldService worlds;
    @Autowired AccountRepository accounts;
    @Autowired VillageRepository villages;
    @Autowired MovementRepository movements;
    @Autowired UnitStockRepository unitStocks;
    @Autowired MovementService movementService;
    @Autowired TickService tick;

    @Test
    void populationCalculationDoesNotOverflowForLargeUnitCounts() {
        long expected = (long) UnitType.SNOB.popCost * Integer.MAX_VALUE;
        assertEquals(expected, MovementService.totalPopulation(Map.of(UnitType.SNOB, Integer.MAX_VALUE)));
    }

    @Test
    void dueMovementsComeInArrivalOrder() {
        World world = worlds.createWorld("order-test", 1);
        Account player = new Account();
        player.setUsername("ordertester");
        player.setPasswordHash("x");
        accounts.save(player);
        Village home = worlds.joinWorld(world, player);
        Village camp = new Village();
        camp.setName("Abandoned Camp");
        camp.setWorld(world);
        camp.setOwnerType(OwnerType.BARBARIAN);
        camp.setX(home.getX() < 500 ? 900 : 100);
        camp.setY(home.getY() < 500 ? 950 : 50);
        camp.setResourcesSettledAt(Instant.now());
        villages.save(camp);

        Instant t = Instant.now().minusSeconds(60);
        Movement noble = attack(home, camp, UnitType.SNOB, t.plusMillis(900));
        Movement clear = attack(home, camp, UnitType.AXE, t.plusMillis(200));
        Movement fake = attack(home, camp, UnitType.RAM, t.plusMillis(200));

        List<Long> due = movements.findTop50ByArrivesAtLessThanEqualOrderByArrivesAtAscIdAsc(Instant.now()).stream()
                .map(Movement::getId)
                .filter(id -> List.of(noble.getId(), clear.getId(), fake.getId()).contains(id))
                .toList();
        assertEquals(List.of(clear.getId(), fake.getId(), noble.getId()), due);
    }

    @Test
    void victoriousAttackReturnsSurvivorsToTheOriginVillage() {
        World world = worlds.createWorld("attack-return-test", 1);
        Account player = new Account();
        player.setUsername("attackreturntester");
        player.setPasswordHash("x");
        Village home = worlds.joinWorld(world, accounts.save(player));
        Village target = new Village();
        target.setName("Abandoned Camp");
        target.setWorld(world);
        target.setOwnerType(OwnerType.BARBARIAN);
        target.setX(home.getX() < 500 ? 900 : 100);
        target.setY(home.getY() < 500 ? 950 : 50);
        target.setResourcesSettledAt(Instant.now());
        villages.save(target);

        UnitStock axes = new UnitStock();
        axes.setVillage(home);
        axes.setType(UnitType.AXE);
        axes.setCount(1_000);
        unitStocks.save(axes);

        Movement outbound = movementService.sendAttack(home, target, Map.of(UnitType.AXE, 1_000));
        outbound.setArrivesAt(Instant.now().minusSeconds(1));
        movements.save(outbound);

        tick.tick();

        Movement returning = movements.findAll().stream()
                .filter(m -> m.getType() == MovementType.RETURN)
                .findFirst().orElse(null);
        assertNotNull(returning, "A victorious attack with survivors must create a return movement");
        assertEquals(target.getId(), returning.getOriginVillage().getId());
        assertEquals(home.getId(), returning.getTargetVillage().getId());
        int survivors = returning.getUnits().getOrDefault(UnitType.AXE, 0);
        assertTrue(survivors > 0 && survivors <= 1_000);

        returning.setArrivesAt(Instant.now().minusSeconds(1));
        movements.save(returning);
        tick.tick();

        assertTrue(movements.findAll().stream().noneMatch(m -> m.getType() == MovementType.RETURN));
        assertEquals(survivors, unitStocks.findByVillageAndType(home, UnitType.AXE).orElseThrow().getCount());
    }

    private Movement attack(Village from, Village to, UnitType unit, Instant arrivesAt) {
        Movement m = new Movement();
        m.setOriginVillage(from);
        m.setTargetVillage(to);
        m.setType(MovementType.ATTACK);
        m.getUnits().putAll(Map.of(unit, 1));
        m.setDepartedAt(arrivesAt.minusSeconds(600));
        m.setArrivesAt(arrivesAt);
        return movements.save(m);
    }
}
