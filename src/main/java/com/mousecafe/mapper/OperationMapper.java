package com.mousecafe.mapper;

import com.mousecafe.model.DayRecord;
import com.mousecafe.persistence.PersistenceRows.BranchRow;
import com.mousecafe.persistence.PersistenceRows.PackageRow;
import com.mousecafe.persistence.PersistenceRows.ReceiptRow;
import com.mousecafe.persistence.PersistenceRows.StockRow;
import com.mousecafe.persistence.PersistenceRows.WarehouseRow;
import java.util.Collection;
import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface OperationMapper {
    int initializeWallet(@Param("userId") long userId, @Param("coins") long coins);
    long findCoins(long userId);
    int saveCoins(@Param("userId") long userId, @Param("coins") long coins);
    int addRecipes(@Param("userId") long userId, @Param("ids") Collection<String> ids);
    List<String> findRecipes(long userId);
    int addBranches(@Param("userId") long userId, @Param("ids") Collection<String> ids);
    List<String> findBranches(long userId);
    BranchRow findBranch(@Param("userId") long userId, @Param("branchId") String branchId);
    int insertBranch(
        @Param("userId") long userId,
        @Param("branchId") String branchId,
        @Param("state") BranchRow state
    );
    int saveBranch(
        @Param("userId") long userId,
        @Param("branchId") String branchId,
        @Param("state") BranchRow state
    );
    List<WarehouseRow> findWarehouse(
        @Param("userId") long userId,
        @Param("branchId") String branchId
    );
    List<StockRow> findStocks(@Param("userId") long userId, @Param("branchId") String branchId);
    List<String> findEquipment(@Param("userId") long userId, @Param("branchId") String branchId);
    List<PackageRow> findPackages(@Param("userId") long userId, @Param("branchId") String branchId);
    int saveWarehouse(
        @Param("userId") long userId,
        @Param("branchId") String branchId,
        @Param("rows") Collection<WarehouseRow> rows,
        @Param("capacity") int capacity
    );
    int saveStocks(
        @Param("userId") long userId,
        @Param("branchId") String branchId,
        @Param("rows") Collection<StockRow> rows
    );
    int deletePackages(@Param("userId") long userId, @Param("branchId") String branchId);
    int insertPackage(
        @Param("userId") long userId,
        @Param("branchId") String branchId,
        @Param("pack") PackageRow pack
    );
    int addEquipment(
        @Param("userId") long userId,
        @Param("branchId") String branchId,
        @Param("ids") Collection<String> ids
    );
    ReceiptRow findReceipt(@Param("userId") long userId, @Param("requestId") String requestId);
    int insertReceipt(
        @Param("userId") long userId,
        @Param("requestId") String requestId,
        @Param("signature") String signature,
        @Param("response") String response
    );
    int recordDay(
        @Param("userId") long userId,
        @Param("branchId") String branchId,
        @Param("day") int day,
        @Param("record") DayRecord record
    );
}
