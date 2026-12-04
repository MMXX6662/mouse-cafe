package com.mousecafe.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface ProgressMapper {
    int ensureAndLock(@Param("userId") long userId, @Param("payload") String payload);
    String lockPayload(long userId);
    int save(@Param("userId") long userId, @Param("payload") String payload);
}
