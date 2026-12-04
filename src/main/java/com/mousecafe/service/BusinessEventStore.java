package com.mousecafe.service;

import com.mousecafe.config.BusinessEventConfig;
import com.mousecafe.mapper.BusinessEventMapper;
import com.mousecafe.model.BusinessEvent;
import com.mousecafe.model.DailyBusinessStats;
import java.util.List;
import java.util.Objects;
import org.apache.ibatis.exceptions.PersistenceException;
import org.apache.ibatis.session.SqlSessionFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class BusinessEventStore {

    public record Selection(
        int dayNumber,
        BusinessEvent event,
        String reason,
        boolean fallbackUsed
    ) {}

    private static final Logger log = LoggerFactory.getLogger(BusinessEventStore.class);
    private final SqlSessionFactory sessions;
    private final AiBusinessEventService ai;
    private final BusinessEventCandidateService candidates;

    public BusinessEventStore(
        @Qualifier("eventSqlSessionFactory") SqlSessionFactory sessions,
        AiBusinessEventService ai,
        BusinessEventCandidateService candidates
    ) {
        this.sessions = sessions;
        this.ai = ai;
        this.candidates = candidates;
    }

    public Selection getOrCreate(
        long userId,
        int day,
        DailyBusinessStats stats,
        ShopService.Wallet wallet
    ) {
        return getOrCreate(userId, day, stats, wallet, "OLD_STREET");
    }

    public Selection getOrCreate(
        long userId,
        int day,
        DailyBusinessStats stats,
        ShopService.Wallet wallet,
        String branchId
    ) {
        List<BusinessEvent> legal = candidates.buildCandidates(wallet);
        String lockName = "mousecafe-event-" + userId + "-" + branchId + "-" + day;
        // This session uses its own autocommit connection, not the player's transaction connection.
        try (var session = sessions.openSession(true)) {
            BusinessEventMapper mapper = session.getMapper(BusinessEventMapper.class);
            if (!Integer.valueOf(1).equals(mapper.acquireLock(lockName))) {
                throw new IllegalStateException("事件正在准备，请重试");
            }
            try {
                var saved = mapper.find(userId, day, branchId);
                if (saved != null) {
                    return new Selection(
                        day,
                        Objects.requireNonNull(BusinessEventConfig.find(saved.eventId())),
                        saved.reason(),
                        saved.fallbackUsed()
                    );
                }
                BusinessEvent fallback = legal.get(Math.floorMod(day - 2, 3));
                Selection selected = new Selection(day, fallback, "按本地经营规则安排。", true);
                // Commit the fallback before contacting AI; a crash must not cause a new roll.
                mapper.reserve(userId, day, branchId, fallback.id(), selected.reason());
                AiBusinessEventService.Choice choice = requestChoice(stats, legal);
                if (
                    choice != null &&
                    legal.stream().anyMatch(event -> event.id().equals(choice.eventId()))
                ) {
                    selected = new Selection(
                        day,
                        BusinessEventConfig.find(choice.eventId()),
                        choice.reason(),
                        false
                    );
                    mapper.selectEvent(userId, day, branchId, choice.eventId(), choice.reason());
                }
                log.info(
                    "[AI EVENT] Day: {}; Candidate events: {}; AI selected: {}; Validated result: {}; Fallback used: {}",
                    day,
                    legal.stream().map(BusinessEvent::id).toList(),
                    choice == null ? "unavailable/rejected" : choice.eventId(),
                    selected.event().id(),
                    selected.fallbackUsed()
                );
                return selected;
            } finally {
                mapper.releaseLock(lockName);
            }
        } catch (PersistenceException exception) {
            throw new IllegalStateException("今日事件保存失败，请重试", exception);
        }
    }

    private AiBusinessEventService.Choice requestChoice(
        DailyBusinessStats stats,
        List<BusinessEvent> legal
    ) {
        try {
            return ai.select(stats, legal);
        } catch (Exception exception) {
            if (exception instanceof InterruptedException) Thread.currentThread().interrupt();
            return null;
        }
    }
}
