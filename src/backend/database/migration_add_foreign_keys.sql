-- Migration: Add budget_id, goal_id, debt_id columns to transactions table
-- This script adds the missing columns and foreign key constraints to the transactions table

-- Check if budget_id column exists, if not add it
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS budget_id INT DEFAULT NULL AFTER category_id;

-- Check if goal_id column exists, if not add it
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS goal_id INT DEFAULT NULL AFTER budget_id;

-- Check if debt_id column exists, if not add it
-- (It may already exist if schema.sql was run fresh)
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS debt_id INT DEFAULT NULL AFTER goal_id;

-- Add or update foreign key constraints (this may fail if they already exist, but that's OK)
-- First, we need to drop existing foreign keys if they exist

-- For MySQL, we can use IF EXISTS in newer versions
-- For older MySQL, we'll just attempt to add them (will error if they exist, which is fine)

-- Ensure indexes exist for the foreign keys
ALTER TABLE transactions 
ADD INDEX IF NOT EXISTS idx_budget (budget_id),
ADD INDEX IF NOT EXISTS idx_goal (goal_id),
ADD INDEX IF NOT EXISTS idx_debt (debt_id);

-- Try to add foreign key constraints
-- These might fail if they already exist, which is acceptable
SET FOREIGN_KEY_CHECKS=0;

ALTER TABLE transactions 
DROP FOREIGN KEY IF EXISTS transactions_ibfk_4;

ALTER TABLE transactions 
ADD CONSTRAINT transactions_ibfk_4 FOREIGN KEY (budget_id) 
REFERENCES budgets(id) ON DELETE CASCADE;

ALTER TABLE transactions 
DROP FOREIGN KEY IF EXISTS transactions_ibfk_5;

ALTER TABLE transactions 
ADD CONSTRAINT transactions_ibfk_5 FOREIGN KEY (goal_id) 
REFERENCES savings_goals(id) ON DELETE CASCADE;

ALTER TABLE transactions 
DROP FOREIGN KEY IF EXISTS transactions_ibfk_6;

ALTER TABLE transactions 
ADD CONSTRAINT transactions_ibfk_6 FOREIGN KEY (debt_id) 
REFERENCES debts(id) ON DELETE CASCADE;

SET FOREIGN_KEY_CHECKS=1;

-- Cleanup: Delete orphaned transactions that reference deleted budgets/goals/debts
-- (these should now be handled by CASCADE DELETE)

DELETE FROM transactions 
WHERE budget_id IS NOT NULL 
AND budget_id NOT IN (SELECT id FROM budgets);

DELETE FROM transactions 
WHERE goal_id IS NOT NULL 
AND goal_id NOT IN (SELECT id FROM savings_goals);

DELETE FROM transactions 
WHERE debt_id IS NOT NULL 
AND debt_id NOT IN (SELECT id FROM debts);

-- Verify the changes
SELECT COUNT(*) as total_transactions,
       COUNT(budget_id) as transactions_with_budget,
       COUNT(goal_id) as transactions_with_goal,
       COUNT(debt_id) as transactions_with_debt
FROM transactions;

SHOW CREATE TABLE transactions\G
