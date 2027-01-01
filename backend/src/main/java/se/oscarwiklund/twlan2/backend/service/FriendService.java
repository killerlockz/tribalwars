package se.oscarwiklund.twlan2.backend.service;

import se.oscarwiklund.twlan2.backend.domain.Account;
import se.oscarwiklund.twlan2.backend.domain.Friendship;
import se.oscarwiklund.twlan2.backend.repo.AccountRepository;
import se.oscarwiklund.twlan2.backend.repo.FriendshipRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

// Friends (profile > Friends): a request the other player accepts or declines; either side can end it.
@Service
public class FriendService {

    static final int MAX = 100;

    // status: friend, incoming (they asked you), outgoing (you asked them); lastSeen only for friends.
    public record Friend(Long id, String name, String status, Instant lastSeen) {}

    private final FriendshipRepository friendships;
    private final AccountRepository accounts;

    public FriendService(FriendshipRepository friendships, AccountRepository accounts) {
        this.friendships = friendships;
        this.accounts = accounts;
    }

    @Transactional(readOnly = true)
    public List<Friend> list(Account me) {
        return friendships.findByRequesterIdOrTargetId(me.getId(), me.getId()).stream().map(f -> {
            boolean mine = f.getRequesterId().equals(me.getId());
            Account other = accounts.findById(mine ? f.getTargetId() : f.getRequesterId()).orElse(null);
            if (other == null) return null;
            String status = f.isAccepted() ? "friend" : mine ? "outgoing" : "incoming";
            return new Friend(f.getId(), other.getUsername(), status, f.isAccepted() ? other.getLastLoginAt() : null);
        }).filter(java.util.Objects::nonNull).sorted(Comparator.comparing(f -> f.name().toLowerCase())).toList();
    }

    @Transactional
    public void request(Account me, String name) {
        Account other = accounts.findByUsernameLower(name == null ? "" : name.trim().toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("Игрок с таким именем не найден"));
        if (other.getId().equals(me.getId())) throw new IllegalArgumentException("Нельзя добавить самого себя");
        if (other.isNpc()) throw new IllegalArgumentException(other.getUsername() + " does not accept friend requests");
        var incoming = friendships.findByRequesterIdAndTargetId(other.getId(), me.getId());
        if (incoming.isPresent()) { // they already asked: this answers it
            incoming.get().setAccepted(true);
            friendships.save(incoming.get());
            return;
        }
        if (friendships.findByRequesterIdAndTargetId(me.getId(), other.getId()).isPresent()) {
            throw new IllegalArgumentException("Вы уже отправили игроку " + other.getUsername() + " запрос в друзья");
        }
        if (friendships.findByRequesterIdOrTargetId(me.getId(), me.getId()).size() >= MAX) {
            throw new IllegalArgumentException("Можно иметь не более " + MAX + " друзей и запросов в друзья");
        }
        Friendship f = new Friendship();
        f.setRequesterId(me.getId());
        f.setTargetId(other.getId());
        f.setCreatedAt(Instant.now());
        friendships.save(f);
    }

    @Transactional
    public void accept(Account me, Long id) {
        Friendship f = friendships.findById(id).filter(x -> x.getTargetId().equals(me.getId()))
                .orElseThrow(() -> new IllegalArgumentException("Такого запроса в друзья не существует"));
        f.setAccepted(true);
        friendships.save(f);
    }

    // Declines, withdraws or ends a friendship.
    @Transactional
    public void remove(Account me, Long id) {
        Friendship f = friendships.findById(id)
                .filter(x -> x.getTargetId().equals(me.getId()) || x.getRequesterId().equals(me.getId()))
                .orElseThrow(() -> new IllegalArgumentException("Такого друга не существует"));
        friendships.delete(f);
    }
}
