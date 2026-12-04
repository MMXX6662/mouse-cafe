-- Back up mouse_cafe before running. Additive and repeatable; never deletes old JSON.
USE mouse_cafe;
CREATE TABLE IF NOT EXISTS player_wallet (
 user_id BIGINT PRIMARY KEY, coins BIGINT NOT NULL, FOREIGN KEY(user_id) REFERENCES cafe_users(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS branch_operation (
 user_id BIGINT NOT NULL, branch_id VARCHAR(32) NOT NULL, day_number INT NOT NULL,
 phase VARCHAR(16) NOT NULL, elapsed_ms BIGINT NOT NULL DEFAULT 0, supply_day INT NOT NULL DEFAULT 0,
 runtime JSON NOT NULL, PRIMARY KEY(user_id,branch_id), FOREIGN KEY(user_id) REFERENCES cafe_users(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS branch_warehouse (
 user_id BIGINT NOT NULL, branch_id VARCHAR(32) NOT NULL, material VARCHAR(32) NOT NULL,
 amount INT NOT NULL, capacity INT NOT NULL, PRIMARY KEY(user_id,branch_id,material),
 FOREIGN KEY(user_id,branch_id) REFERENCES branch_operation(user_id,branch_id), CHECK(amount>=0 AND amount<=capacity)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS branch_device_stock (
 user_id BIGINT NOT NULL, branch_id VARCHAR(32) NOT NULL, material VARCHAR(32) NOT NULL,
 level INT NOT NULL, amount INT NOT NULL, capacity INT NOT NULL,
 PRIMARY KEY(user_id,branch_id,material), FOREIGN KEY(user_id,branch_id) REFERENCES branch_operation(user_id,branch_id),
 CHECK(level BETWEEN 1 AND 5), CHECK(amount>=0 AND amount<=capacity)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS branch_material_package (
 user_id BIGINT NOT NULL, branch_id VARCHAR(32) NOT NULL, location VARCHAR(12) NOT NULL,
 material VARCHAR(32) NOT NULL, amount INT NOT NULL, x DOUBLE NOT NULL, y DOUBLE NOT NULL,
 PRIMARY KEY(user_id,branch_id,location), FOREIGN KEY(user_id,branch_id) REFERENCES branch_operation(user_id,branch_id), CHECK(amount>0)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS branch_equipment (
 user_id BIGINT NOT NULL, branch_id VARCHAR(32) NOT NULL, equipment_id VARCHAR(48) NOT NULL,
 PRIMARY KEY(user_id,branch_id,equipment_id), FOREIGN KEY(user_id,branch_id) REFERENCES branch_operation(user_id,branch_id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS player_recipe (
 user_id BIGINT NOT NULL, recipe_id VARCHAR(48) NOT NULL, PRIMARY KEY(user_id,recipe_id), FOREIGN KEY(user_id) REFERENCES cafe_users(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS branch_daily_record (
 user_id BIGINT NOT NULL, branch_id VARCHAR(32) NOT NULL, day_number INT NOT NULL,
 revenue INT NOT NULL, completed_orders INT NOT NULL, failed_orders INT NOT NULL,
 saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,branch_id,day_number),
 FOREIGN KEY(user_id,branch_id) REFERENCES branch_operation(user_id,branch_id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS operation_receipt (
 user_id BIGINT NOT NULL, request_id VARCHAR(64) NOT NULL, signature VARCHAR(240) NOT NULL,
 response JSON NOT NULL, PRIMARY KEY(user_id,request_id), FOREIGN KEY(user_id) REFERENCES cafe_users(id)
) ENGINE=InnoDB;
-- wallet.coins is the spendable balance. game.money is today's income, already
-- credited at delivery in v0.8: never add it again during migration.
INSERT IGNORE INTO player_wallet(user_id,coins)
 SELECT user_id, COALESCE(CAST(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.wallet.coins')) AS SIGNED),0) FROM cafe_progress;
INSERT IGNORE INTO player_recipe(user_id,recipe_id)
 SELECT p.user_id, r.recipe_id FROM cafe_progress p,
 JSON_TABLE(p.payload,'$.wallet.ownedRecipes[*]' COLUMNS(recipe_id VARCHAR(48) PATH '$')) AS r;
-- Existing branch game snapshots and installed upgrades are imported atomically
-- on that account's first v0.9 access under cafe_progress FOR UPDATE.
-- Old data had one shared game, so it is assigned to currentBranchId exactly once.

-- Preserve old event rows as OLD_STREET; allow each branch its own daily event.
SET @event_migration = (SELECT IF(COUNT(*)=0,
 'ALTER TABLE business_events ADD COLUMN branch_id VARCHAR(32) NOT NULL DEFAULT ''OLD_STREET'', DROP PRIMARY KEY, ADD PRIMARY KEY(user_id,branch_id,day_number)',
 'SELECT 1') FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='business_events' AND COLUMN_NAME='branch_id');
PREPARE migrate_events FROM @event_migration;
EXECUTE migrate_events;
DEALLOCATE PREPARE migrate_events;

CREATE TABLE IF NOT EXISTS player_branch_access (
 user_id BIGINT NOT NULL, branch_id VARCHAR(32) NOT NULL,
 PRIMARY KEY(user_id,branch_id), FOREIGN KEY(user_id) REFERENCES cafe_users(id)
) ENGINE=InnoDB;
INSERT IGNORE INTO player_branch_access(user_id,branch_id)
 SELECT p.user_id,b.branch_id FROM cafe_progress p,
 JSON_TABLE(p.payload,'$.unlockedBranches[*]' COLUMNS(branch_id VARCHAR(32) PATH '$')) AS b;
