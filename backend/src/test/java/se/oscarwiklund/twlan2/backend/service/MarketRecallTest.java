package se.oscarwiklund.twlan2.backend.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import se.oscarwiklund.twlan2.backend.domain.*;
import se.oscarwiklund.twlan2.backend.repo.*;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;

// A delivery can be called back for 5 minutes; the merchants come home as fast as they went out, cargo included.
@SpringBootTest
@Transactional
class MarketRecallTest {

    @Autowired WorldService worlds;
    @Autowired AccountRepository accounts;
    @Autowired MarketService market;
    @Autowired TransportRepository transports;
    @Autowired BuildingRepository buildings;

    private Account account(String name) {
        Account a = new Account();
        a.setUsername(name + System.nanoTime() % 100000);
        a.setPasswordHash("x");
        return accounts.save(a);
    }

    @Test
    void droppingAVillageRemovesTransportsInBothDirections() {
        World world = worlds.createWorld("drop-market-" + System.nanoTime(), 1);
        Account first = account("first");
        Account second = account("second");
        Village from = worlds.joinWorld(world, first);
        Village target = worlds.joinWorld(world, second);
        buildings.findByVillageAndType(from, BuildingType.MARKET).orElseThrow().setLevel(5);
        buildings.findByVillageAndType(target, BuildingType.MARKET).orElseThrow().setLevel(5);
        from.setWood(500);
        target.setClay(500);

        Transport outgoing = market.send(from, target, 100, 0, 0);
        Transport incoming = market.send(target, from, 0, 100, 0);

        market.dropVillage(target.getId());

        assertTrue(transports.findById(outgoing.getId()).isEmpty());
        assertTrue(transports.findById(incoming.getId()).isEmpty());
    }

    @Test
    void aFreshDeliveryTurnsAroundWithItsCargo() {
        World world = worlds.createWorld("recall-market", 1);
        Account me = account("trader"), other = account("buyer");
        Village from = worlds.joinWorld(world, me);
        Village to = worlds.joinWorld(world, other);
        Building m = buildings.findByVillageAndType(from, BuildingType.MARKET).orElseThrow();
        m.setLevel(5);
        buildings.save(m);
        from.setWood(500);
        Transport t = market.send(from, to, 100, 0, 0);
        t.setDepartedAt(Instant.now().minusSeconds(60));
        transports.save(t);

        assertThrows(MarketService.MarketException.class, () -> market.recall(other, t.getId()));
        market.recall(me, t.getId());
        Transport back = transports.findById(t.getId()).orElseThrow();
        assertTrue(back.isReturning());
        assertEquals(100, back.getBackWood());
        assertTrue(back.getArrivesAt().isBefore(Instant.now().plusSeconds(62)));
        assertThrows(MarketService.MarketException.class, () -> market.recall(me, t.getId()));
    }
}
