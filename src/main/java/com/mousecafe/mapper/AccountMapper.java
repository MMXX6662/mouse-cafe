package com.mousecafe.mapper;

import com.mousecafe.persistence.PersistenceRows.AccountRow;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface AccountMapper {
    AccountRow findByName(String normalizedName);
    AccountRow findById(long userId);
    int insert(
        @Param("username") String username,
        @Param("normalizedName") String normalizedName,
        @Param("passwordHash") String passwordHash
    );
}
