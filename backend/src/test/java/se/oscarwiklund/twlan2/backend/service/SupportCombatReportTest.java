package se.oscarwiklund.twlan2.backend.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import se.oscarwiklund.twlan2.backend.domain.*;
import se.oscarwiklund.twlan2.backend.repo.AccountRepository;
import se.oscarwiklund.twlan2.backend.repo.CombatReportRepository;
import se.oscarwiklund.twlan2.backend.repo.MovementRepository;
import se.oscarwiklund.twlan2.backend.repo.StationedTroopsRepository;
import se.oscarwiklund.twlan2.backend.repo.UnitStockRepository;

import java.time.Instant;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class SupportCombatReportTest {

    @Autowired WorldService worlds;
    @Autowired AccountRepository accounts;
    @Autowired CombatReportRepository reports;
    @Autowired MovementRepository movements;
    @Autowired StationedTroopsRepository stationed;
    @Autowired UnitStockRepository stocks;
    @Autowired SupportService support;
    @Autowired TickService tick;

    private Account account(String name) {
        Account a = new Account();
        a.setUsername(name + "-" + System.nanoTime());
        a.setPasswordHash("x");
        return accounts.save(a);
    }

    @Test
    void partialBattleLossesLeaveCorrectSurvivorsWithEachOwner() {
        World world = worlds.createWorld("support-partial-loss-test", 1);
        Account defender = account("defender");
        Account ally = account("ally");
        Account secondAlly = account("second-ally");
        Village host = worlds.joinWorld(world, defender);
        Village allyHome = worlds.joinWorld(world, ally);
        Village secondAllyHome = worlds.joinWorld(world, secondAlly);

        stocks.deleteAll(stocks.findByVillage(host));
        UnitStock garrison = new UnitStock();
        garrison.setVillage(host);
        garrison.setType(UnitType.SPEAR);
        garrison.setCount(10);
        stocks.save(garrison);
        support.station(allyHome, host, Map.of(UnitType.SPEAR, 20));
        support.station(secondAllyHome, host, Map.of(UnitType.SPEAR, 10));

        Map<Long, Long> lost = support.applyDefenderLosses(host, Map.of(UnitType.SPEAR, 12));

        assertEquals(7, stocks.findByVillageAndType(host, UnitType.SPEAR).orElseThrow().getCount());
        var armies = stationed.findByHostVillage(host);
        assertEquals(2, armies.size());
        assertEquals(14, armies.stream().filter(a -> a.getOriginVillage().equals(allyHome))
                .findFirst().orElseThrow().getUnits().get(UnitType.SPEAR));
        assertEquals(7, armies.stream().filter(a -> a.getOriginVillage().equals(secondAllyHome))
                .findFirst().orElseThrow().getUnits().get(UnitType.SPEAR));
        assertEquals(6L, lost.get(ally.getId()));
        assertEquals(3L, lost.get(secondAlly.getId()));
    }

    @Test
    void battleLossesIncludeStationedAlliesAndEachDefenderGetsAReport() {
        World world = worlds.createWorld("support-combat-report-test", 1);
        Account attacker = account("attacker");
        Account defender = account("defender");
        Account ally = account("ally");
        Account secondAlly = account("second-ally");
        Village origin = worlds.joinWorld(world, attacker);
        Village host = worlds.joinWorld(world, defender);
        Village allyHome = worlds.joinWorld(world, ally);
        Village secondAllyHome = worlds.joinWorld(world, secondAlly);

        stocks.deleteAll(stocks.findByVillage(host));
        UnitStock garrison = new UnitStock();
        garrison.setVillage(host);
        garrison.setType(UnitType.SPEAR);
        garrison.setCount(10);
        stocks.save(garrison);
        support.station(allyHome, host, Map.of(UnitType.SPEAR, 20));
        support.station(secondAllyHome, host, Map.of(UnitType.SPEAR, 10));

        Movement attack = new Movement();
        attack.setOriginVillage(origin);
        attack.setTargetVillage(host);
        attack.setType(MovementType.ATTACK);
        attack.getUnits().put(UnitType.AXE, 10_000);
        attack.setDepartedAt(Instant.now().minusSeconds(600));
        attack.setArrivesAt(Instant.now().minusSeconds(1));
        movements.save(attack);

        tick.tick();

        assertEquals(0, stocks.findByVillageAndType(host, UnitType.SPEAR).orElseThrow().getCount(),
                "The host garrison must receive its share of the battle losses");
        assertTrue(stationed.findByHostVillage(host).isEmpty(),
                "A support army wiped out in battle must be removed");

        var attackerReports = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), attacker.getId());
        var defenderReports = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), defender.getId());
        var allyReports = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), ally.getId());
        var secondAllyReports = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), secondAlly.getId());
        assertEquals(1, attackerReports.size());
        assertEquals(1, defenderReports.size());
        assertEquals(1, allyReports.size());
        assertEquals(1, secondAllyReports.size());
        assertFalse(attackerReports.get(0).isDefenderView());
        assertTrue(defenderReports.get(0).isDefenderView());
        assertTrue(allyReports.get(0).isDefenderView());
        assertEquals(BattleOutcome.ATTACKER_WIN, attackerReports.get(0).getOutcome());
        assertEquals(40, attackerReports.get(0).getDefenderLosses().get(UnitType.SPEAR),
                "The battle report must include losses from the garrison and both stationed support armies");
        assertEquals(40, allyReports.get(0).getDefenderLosses().get(UnitType.SPEAR));
        assertEquals(40, secondAllyReports.get(0).getDefenderLosses().get(UnitType.SPEAR));
    }

    @Test
    void partialBattleLossesAreAppliedToTheGarrisonAndEverySupportArmy() {
        World world = worlds.createWorld("support-partial-combat-test", 1);
        Account attacker = account("partial-attacker");
        Account defender = account("partial-defender");
        Account ally = account("partial-ally");
        Account secondAlly = account("partial-second-ally");
        Village origin = worlds.joinWorld(world, attacker);
        Village host = worlds.joinWorld(world, defender);
        Village allyHome = worlds.joinWorld(world, ally);
        Village secondAllyHome = worlds.joinWorld(world, secondAlly);

        stocks.deleteAll(stocks.findByVillage(host));
        UnitStock garrison = new UnitStock();
        garrison.setVillage(host);
        garrison.setType(UnitType.SPEAR);
        garrison.setCount(10);
        stocks.save(garrison);
        support.station(allyHome, host, Map.of(UnitType.SPEAR, 20));
        support.station(secondAllyHome, host, Map.of(UnitType.SPEAR, 10));

        Movement attack = new Movement();
        attack.setOriginVillage(origin);
        attack.setTargetVillage(host);
        attack.setType(MovementType.ATTACK);
        attack.getUnits().put(UnitType.AXE, 10);
        attack.setDepartedAt(Instant.now().minusSeconds(600));
        attack.setArrivesAt(Instant.now().minusSeconds(1));
        movements.save(attack);

        tick.tick();

        var attackerReports = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), attacker.getId());
        var defenderReports = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), defender.getId());
        var allyReports = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), ally.getId());
        var secondAllyReports = reports.findByWorldIdAndAccountIdOrderByOccurredAtDesc(world.getId(), secondAlly.getId());
        assertEquals(1, attackerReports.size());
        assertEquals(1, defenderReports.size());
        assertEquals(1, allyReports.size());
        assertEquals(1, secondAllyReports.size());

        var report = attackerReports.get(0);
        assertEquals(BattleOutcome.DEFENDER_WIN, report.getOutcome());
        int lost = report.getDefenderLosses().getOrDefault(UnitType.SPEAR, 0);
        assertTrue(lost > 0 && lost < 40, "The chosen forces must cause partial, not total, defender losses");

        int hostLeft = stocks.findByVillageAndType(host, UnitType.SPEAR).orElseThrow().getCount();
        int allyLeft = stationed.findByHostVillage(host).stream()
                .filter(a -> a.getOriginVillage().equals(allyHome))
                .findFirst().orElseThrow().getUnits().getOrDefault(UnitType.SPEAR, 0);
        int secondAllyLeft = stationed.findByHostVillage(host).stream()
                .filter(a -> a.getOriginVillage().equals(secondAllyHome))
                .findFirst().orElseThrow().getUnits().getOrDefault(UnitType.SPEAR, 0);
        assertEquals(40 - lost, hostLeft + allyLeft + secondAllyLeft,
                "Every defender survivor must remain with its original owner");
        assertEquals(lost, 40 - hostLeft - allyLeft - secondAllyLeft);
        assertEquals(lost, allyReports.get(0).getDefenderLosses().get(UnitType.SPEAR));
        assertEquals(lost, secondAllyReports.get(0).getDefenderLosses().get(UnitType.SPEAR));
    }

    @Test
    void mixedUnitLossesAreSplitIndependentlyAndRemainWithTheirOriginalOwners() {
        World world = worlds.createWorld("support-mixed-loss-test", 1);
        Account defender = account("mixed-defender");
        Account ally = account("mixed-ally");
        Account secondAlly = account("mixed-second-ally");
        Village host = worlds.joinWorld(world, defender);
        Village allyHome = worlds.joinWorld(world, ally);
        Village secondAllyHome = worlds.joinWorld(world, secondAlly);

        stocks.deleteAll(stocks.findByVillage(host));
        UnitStock hostSpears = new UnitStock();
        hostSpears.setVillage(host);
        hostSpears.setType(UnitType.SPEAR);
        hostSpears.setCount(10);
        stocks.save(hostSpears);
        UnitStock hostAxes = new UnitStock();
        hostAxes.setVillage(host);
        hostAxes.setType(UnitType.AXE);
        hostAxes.setCount(6);
        stocks.save(hostAxes);
        support.station(allyHome, host, Map.of(UnitType.SPEAR, 20, UnitType.AXE, 3));
        support.station(secondAllyHome, host, Map.of(UnitType.SPEAR, 10, UnitType.AXE, 9));

        Map<Long, Long> lostByOwner = support.applyDefenderLosses(host,
                Map.of(UnitType.SPEAR, 12, UnitType.AXE, 9));

        assertEquals(7, stocks.findByVillageAndType(host, UnitType.SPEAR).orElseThrow().getCount());
        assertEquals(3, stocks.findByVillageAndType(host, UnitType.AXE).orElseThrow().getCount());
        var armies = stationed.findByHostVillage(host);
        var allyArmy = armies.stream().filter(a -> a.getOriginVillage().equals(allyHome)).findFirst().orElseThrow();
        var secondAllyArmy = armies.stream().filter(a -> a.getOriginVillage().equals(secondAllyHome)).findFirst().orElseThrow();
        assertEquals(14, allyArmy.getUnits().get(UnitType.SPEAR));
        assertEquals(1, allyArmy.getUnits().get(UnitType.AXE));
        assertEquals(7, secondAllyArmy.getUnits().get(UnitType.SPEAR));
        assertEquals(5, secondAllyArmy.getUnits().get(UnitType.AXE));
        assertEquals(8L, lostByOwner.get(ally.getId()));
        assertEquals(7L, lostByOwner.get(secondAlly.getId()));
    }

}
