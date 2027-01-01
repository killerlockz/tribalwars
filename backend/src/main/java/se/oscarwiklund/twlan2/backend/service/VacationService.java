package se.oscarwiklund.twlan2.backend.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import se.oscarwiklund.twlan2.backend.domain.Account;
import se.oscarwiklund.twlan2.backend.domain.MovementType;
import se.oscarwiklund.twlan2.backend.repo.AccountRepository;
import se.oscarwiklund.twlan2.backend.repo.MovementRepository;

import java.time.Instant;

// Vacation mode: the account's villages can't be attacked and aren't swept as abandoned; it can't send troops itself.
@Service
public class VacationService {

    private final AccountRepository accounts;
    private final MovementRepository movements;

    public VacationService(AccountRepository accounts, MovementRepository movements) {
        this.accounts = accounts;
        this.movements = movements;
    }

    @Transactional
    public Instant set(Account me, boolean on) {
        Account a = accounts.findById(me.getId()).orElseThrow();
        if (on == a.isOnVacation()) return a.getVacationSince();
        if (on && movements.countIncoming(a.getId(), MovementType.ATTACK) > 0) {
            throw new IllegalArgumentException("Нельзя включить режим отпуска, пока к вам направляются атаки.");
        }
        a.setVacationSince(on ? Instant.now() : null);
        return accounts.save(a).getVacationSince();
    }

    @Transactional(readOnly = true)
    public Instant since(Account me) {
        return accounts.findById(me.getId()).map(Account::getVacationSince).orElse(null);
    }
}
