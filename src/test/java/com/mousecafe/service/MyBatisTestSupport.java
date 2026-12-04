package com.mousecafe.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mousecafe.config.PersistenceConfig;
import com.mousecafe.mapper.AccountMapper;
import com.mousecafe.mapper.OperationMapper;
import com.mousecafe.mapper.ProgressMapper;
import javax.sql.DataSource;
import org.mybatis.spring.SqlSessionTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;

/** Test setup and independent SQL assertions can use JDBC; application actions use real MyBatis mappers. */
final class MyBatisTestSupport {

    private MyBatisTestSupport() {}

    static AccountStore accounts(JdbcTemplate jdbc) {
        return new AccountStore(template(jdbc.getDataSource()).getMapper(AccountMapper.class));
    }

    static PlayerStore players(JdbcTemplate jdbc, ObjectMapper json) {
        DataSource dataSource = jdbc.getDataSource();
        SqlSessionTemplate session = template(dataSource);
        return new PlayerStore(
            session.getMapper(ProgressMapper.class),
            new OperationRepository(session.getMapper(OperationMapper.class), json),
            new DataSourceTransactionManager(dataSource),
            json
        );
    }

    static BusinessEventStore events(
        DataSource dataSource,
        AiBusinessEventService ai,
        BusinessEventCandidateService candidates
    ) {
        try {
            return new BusinessEventStore(
                PersistenceConfig.createFactory(dataSource, true),
                ai,
                candidates
            );
        } catch (Exception exception) {
            throw new IllegalStateException(exception);
        }
    }

    static SqlSessionTemplate template(DataSource dataSource) {
        try {
            return new SqlSessionTemplate(PersistenceConfig.createFactory(dataSource, false));
        } catch (Exception exception) {
            throw new IllegalStateException(exception);
        }
    }
}
