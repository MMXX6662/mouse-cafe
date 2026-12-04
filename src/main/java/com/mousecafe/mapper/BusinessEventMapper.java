package com.mousecafe.mapper;

import com.mousecafe.persistence.PersistenceRows.EventRow;
import org.apache.ibatis.annotations.Param;

/** Obtained from one dedicated session so GET_LOCK and RELEASE_LOCK use the same connection. */
public interface BusinessEventMapper {
    Integer acquireLock(String lockName);
    Integer releaseLock(String lockName);
    EventRow find(
        @Param("userId") long userId,
        @Param("day") int day,
        @Param("branchId") String branchId
    );
    int reserve(
        @Param("userId") long userId,
        @Param("day") int day,
        @Param("branchId") String branchId,
        @Param("eventId") String eventId,
        @Param("reason") String reason
    );
    int selectEvent(
        @Param("userId") long userId,
        @Param("day") int day,
        @Param("branchId") String branchId,
        @Param("eventId") String eventId,
        @Param("reason") String reason
    );
}
