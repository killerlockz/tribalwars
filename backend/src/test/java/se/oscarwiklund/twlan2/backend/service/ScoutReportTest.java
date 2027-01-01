package se.oscarwiklund.twlan2.backend.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import se.oscarwiklund.twlan2.backend.domain.*;
import se.oscarwiklund.twlan2.backend.repo.AccountRepository;
import se.oscarwiklund.twlan2.backend.repo.CombatReportRepository;
import se.oscarwiklund.twlan2.backend.repo.MovementRepository;
import se.oscarwiklund.twlan2.backend.repo.UnitStockRepository;

import java.time.Instant;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class ScoutReportTest {

    @Autowired WorldService worlds;
    @Autowired AccountRepository accounts;
    @Autowired UnitStockRepository stocks;
    @Autowired MovementRepository movements;
    @Autowired CombatReportRepository reports;
    @Autowired TickService tick;
    @Autowired SupportService support;

    private Account account(String name) {
        Account account = new Account();
        account.setUsername(name + "-" + System.nanoTime());
        account.setPasswordHash("x");
        return accounts.save(account);
    }

    @Test
    void fourSurvivingScoutsRevealResourcesBuildingsAndTroops() {
        World world = worlds.createWorld("scout-report-test", 1);
        Account attacker = account("scout-attacker");
        Account defender = account("scout-defender");
        Village origin = worlds.joinWorld(world, attacker);
        Village target = worlds.joinWorld(world, defender);
        Village remote = worlds.joinWorld(world, account("scout-remote"));

        UnitStock scouts = stocks.findByVillageAndType(origin, UnitType.SCOUT).orElseGet(() -> {
            UnitStock stock = new UnitStock();
            stock.setVillage(origin);
            stock.setType(UnitType.SCOUT);
            return stock;
        });
        scouts.setCount(4);
        stocks.save(scouts);

        UnitStock spears = stocks.findByVillageAndType(target, UnitType.SPEAR).orElseGet(() -> {
            UnitStock stock = new UnitStock();
            stock.setVillage(target);
            stock.setType(UnitType.SPEAR);
            return stock;
        });
        spears.setCount(12);
        stocks.save(spears);

        Movement away = new Movement();
        away.setOriginVillage(target);
        away.setTargetVillage(remote);
        away.setType(MovementType.ATTACK);
        away.getUnits().put(UnitType.AXE, 5);
        away.setDepartedAt(Instant.now());
        away.setArrivesAt(Instant.now().plusSeconds(300));
        movements.save(away);

        Movement returningHome = new Movement();
        returningHome.setOriginVillage(remote);
        returningHome.setTargetVillage(target);
        returningHome.setType(MovementType.RETURN);
        returningHome.getUnits().put(UnitType.LIGHT, 3);
        returningHome.setDepartedAt(Instant.now().minusSeconds(60));
        returningHome.setArrivesAt(Instant.now().plusSeconds(240));
        movements.save(returningHome);

        // Scouts also reveal this village's own troops stationed as support elsewhere.
        support.station(target, remote, Map.of(UnitType.HEAVY, 7));

        Movement attack = new Movement();
        attack.setOriginVillage(origin);
        attack.setTargetVillage(target);
        attack.setType(MovementType.ATTACK);
        attack.getUnits().put(UnitType.SCOUT, 4);
        attack.setDepartedAt(Instant.now().minusSeconds(600));
        attack.setArrivesAt(Instant.now().minusSeconds(1));
        movements.save(attack);
        tick.tick();

        CombatReport report = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), attacker.getId())
                .stream().findFirst().orElseThrow();

        assertEquals(BattleOutcome.ATTACKER_WIN, report.getOutcome());
        assertEquals(0, report.getAttackerLosses().get(UnitType.SCOUT));
        assertEquals(4, report.getDetail().get("spy_level"));
        assertTrue(report.getDetail().containsKey("spy_wood"));
        assertTrue(report.getDetail().containsKey("spy_clay"));
        assertTrue(report.getDetail().containsKey("spy_iron"));
        assertTrue(report.getDetail().keySet().stream().anyMatch(k -> k.startsWith("spy_building:")));
        assertEquals(12, report.getDetail().get("spy_home:SPEAR"));
        assertEquals(5, report.getDetail().get("spy_away:AXE"));
        assertEquals(3, report.getDetail().get("spy_away:LIGHT"));
        assertEquals(7, report.getDetail().get("spy_away:HEAVY"));

        Movement returning = movements.findAll().stream()
                .filter(m -> m.getType() == MovementType.RETURN)
                .filter(m -> m.getOriginVillage().getId().equals(target.getId()))
                .filter(m -> m.getTargetVillage().getId().equals(origin.getId()))
                .findFirst().orElseThrow(() -> new AssertionError("Surviving scouts must return home"));
        assertEquals(4, returning.getUnits().get(UnitType.SCOUT));
    }

    @Test
    void twoSurvivingScoutsRevealBuildingsButNotTroops() {
        World world = worlds.createWorld("scout-report-level-two-test", 1);
        Account attacker = account("scout-level-two-attacker");
        Account defender = account("scout-level-two-defender");
        Village origin = worlds.joinWorld(world, attacker);
        Village target = worlds.joinWorld(world, defender);

        UnitStock scouts = stocks.findByVillageAndType(origin, UnitType.SCOUT).orElseGet(() -> {
            UnitStock stock = new UnitStock();
            stock.setVillage(origin);
            stock.setType(UnitType.SCOUT);
            return stock;
        });
        scouts.setCount(2);
        stocks.save(scouts);

        UnitStock spears = stocks.findByVillageAndType(target, UnitType.SPEAR).orElseGet(() -> {
            UnitStock stock = new UnitStock();
            stock.setVillage(target);
            stock.setType(UnitType.SPEAR);
            return stock;
        });
        spears.setCount(8);
        stocks.save(spears);

        Movement attack = new Movement();
        attack.setOriginVillage(origin);
        attack.setTargetVillage(target);
        attack.setType(MovementType.ATTACK);
        attack.getUnits().put(UnitType.SCOUT, 2);
        attack.setDepartedAt(Instant.now().minusSeconds(600));
        attack.setArrivesAt(Instant.now().minusSeconds(1));
        movements.save(attack);
        tick.tick();

        CombatReport report = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), attacker.getId())
                .stream().findFirst().orElseThrow();

        assertEquals(BattleOutcome.ATTACKER_WIN, report.getOutcome());
        assertEquals(2, report.getDetail().get("spy_level"));
        assertTrue(report.getDetail().keySet().stream().anyMatch(k -> k.startsWith("spy_building:")));
        assertFalse(report.getDetail().containsKey("spy_home:SPEAR"));
        assertFalse(report.getDetail().containsKey("spy_away:SPEAR"));
    }

    @Test
    void threeSurvivingScoutsRevealHomeTroopsButNotTroopsOutsideTheVillage() {
        World world = worlds.createWorld("scout-report-level-three-test", 1);
        Account attacker = account("scout-level-three-attacker");
        Account defender = account("scout-level-three-defender");
        Village origin = worlds.joinWorld(world, attacker);
        Village target = worlds.joinWorld(world, defender);
        Village remote = worlds.joinWorld(world, account("scout-level-three-remote"));

        UnitStock scouts = stocks.findByVillageAndType(origin, UnitType.SCOUT).orElseGet(() -> {
            UnitStock stock = new UnitStock();
            stock.setVillage(origin);
            stock.setType(UnitType.SCOUT);
            return stock;
        });
        scouts.setCount(3);
        stocks.save(scouts);

        UnitStock spears = stocks.findByVillageAndType(target, UnitType.SPEAR).orElseGet(() -> {
            UnitStock stock = new UnitStock();
            stock.setVillage(target);
            stock.setType(UnitType.SPEAR);
            return stock;
        });
        spears.setCount(8);
        stocks.save(spears);

        Movement away = new Movement();
        away.setOriginVillage(target);
        away.setTargetVillage(remote);
        away.setType(MovementType.ATTACK);
        away.getUnits().put(UnitType.AXE, 5);
        away.setDepartedAt(Instant.now());
        away.setArrivesAt(Instant.now().plusSeconds(300));
        movements.save(away);

        Movement attack = new Movement();
        attack.setOriginVillage(origin);
        attack.setTargetVillage(target);
        attack.setType(MovementType.ATTACK);
        attack.getUnits().put(UnitType.SCOUT, 3);
        attack.setDepartedAt(Instant.now().minusSeconds(600));
        attack.setArrivesAt(Instant.now().minusSeconds(1));
        movements.save(attack);
        tick.tick();

        CombatReport report = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), attacker.getId())
                .stream().findFirst().orElseThrow();

        assertEquals(BattleOutcome.ATTACKER_WIN, report.getOutcome());
        assertEquals(3, report.getDetail().get("spy_level"));
        assertEquals(8, report.getDetail().get("spy_home:SPEAR"));
        assertFalse(report.getDetail().containsKey("spy_away:AXE"));
    }


    @Test
    void defeatedScoutsDoNotRevealAnyIntelligence() {
        World world = worlds.createWorld("scout-report-defeat-test", 1);
        Account attacker = account("scout-defeated-attacker");
        Account defender = account("scout-defeated-defender");
        Village origin = worlds.joinWorld(world, attacker);
        Village target = worlds.joinWorld(world, defender);

        UnitStock attackingScouts = stocks.findByVillageAndType(origin, UnitType.SCOUT).orElseGet(() -> {
            UnitStock stock = new UnitStock();
            stock.setVillage(origin);
            stock.setType(UnitType.SCOUT);
            return stock;
        });
        attackingScouts.setCount(3);
        stocks.save(attackingScouts);

        UnitStock defendingScouts = stocks.findByVillageAndType(target, UnitType.SCOUT).orElseGet(() -> {
            UnitStock stock = new UnitStock();
            stock.setVillage(target);
            stock.setType(UnitType.SCOUT);
            return stock;
        });
        defendingScouts.setCount(8);
        stocks.save(defendingScouts);

        Movement attack = new Movement();
        attack.setOriginVillage(origin);
        attack.setTargetVillage(target);
        attack.setType(MovementType.ATTACK);
        attack.getUnits().put(UnitType.SCOUT, 3);
        attack.setDepartedAt(Instant.now().minusSeconds(600));
        attack.setArrivesAt(Instant.now().minusSeconds(1));
        movements.save(attack);
        tick.tick();

        CombatReport report = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), attacker.getId())
                .stream().findFirst().orElseThrow();

        assertEquals(BattleOutcome.DEFENDER_WIN, report.getOutcome());
        assertEquals(3, report.getAttackerLosses().get(UnitType.SCOUT));
        assertFalse(report.getDetail().containsKey("spy_level"));
        assertFalse(report.getDetail().keySet().stream().anyMatch(k -> k.startsWith("spy_")));
    }

}
