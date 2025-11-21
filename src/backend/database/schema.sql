-- BadyetMate Database Schema
-- Create database
CREATE DATABASE IF NOT EXISTS badyetmate_db;
USE badyetmate_db;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    date_of_birth DATE DEFAULT NULL,
    gender ENUM('male', 'female', 'other', 'prefer_not_to_say') DEFAULT 'prefer_not_to_say',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email)
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT DEFAULT NULL,
    name VARCHAR(255) NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    icon VARCHAR(50) DEFAULT NULL,
    color VARCHAR(7) DEFAULT NULL,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_type (user_id, type)
);

-- Budgets table
CREATE TABLE IF NOT EXISTS budgets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_id INT DEFAULT NULL,
    category_name VARCHAR(255) DEFAULT NULL,
    amount DECIMAL(10,2) NOT NULL,
    spent DECIMAL(10,2) DEFAULT 0,
    period ENUM('monthly', 'weekly', 'yearly') DEFAULT 'monthly',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    status ENUM('on_track', 'warning', 'exceeded') DEFAULT 'on_track',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    INDEX idx_user (user_id),
    INDEX idx_dates (start_date, end_date)
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_id INT DEFAULT NULL,
    budget_id INT DEFAULT NULL,
    goal_id INT DEFAULT NULL,
    debt_id INT DEFAULT NULL,
    amount DECIMAL(10,2) NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    is_recurring BOOLEAN DEFAULT FALSE,
    recurrence_period ENUM('daily', 'weekly', 'monthly', 'yearly') DEFAULT NULL,
    status ENUM('pending', 'completed', 'cancelled') DEFAULT 'completed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (budget_id) REFERENCES budgets(id) ON DELETE CASCADE,
    FOREIGN KEY (goal_id) REFERENCES savings_goals(id) ON DELETE CASCADE,
    FOREIGN KEY (debt_id) REFERENCES debts(id) ON DELETE CASCADE,
    INDEX idx_user_date (user_id, date),
    INDEX idx_category (category_id),
    INDEX idx_budget (budget_id),
    INDEX idx_goal (goal_id),
    INDEX idx_debt (debt_id),
    INDEX idx_status (status)
);

-- Savings Goals table
CREATE TABLE IF NOT EXISTS savings_goals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    target_amount DECIMAL(10,2) NOT NULL,
    current_amount DECIMAL(10,2) DEFAULT 0,
    target_date DATE DEFAULT NULL,
    description TEXT,
    icon VARCHAR(50) DEFAULT 'Target',
    color VARCHAR(7) DEFAULT '#10b981',
    priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
    status ENUM('in_progress', 'completed', 'paused') DEFAULT 'in_progress',
    completed_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user (user_id),
    INDEX idx_status (status)
);

-- Debts table
CREATE TABLE IF NOT EXISTS debts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    creditor VARCHAR(255) DEFAULT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    remaining_amount DECIMAL(10,2) NOT NULL,
    interest_rate DECIMAL(5,2) DEFAULT 0,
    minimum_payment DECIMAL(10,2) NOT NULL,
    due_date DATE DEFAULT NULL,
    payment_strategy ENUM('snowball', 'avalanche', 'custom') DEFAULT 'snowball',
    status ENUM('active', 'paid_off', 'consolidated') DEFAULT 'active',
    paid_off_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user (user_id),
    INDEX idx_status (status)
);

-- Debt Payments table
CREATE TABLE IF NOT EXISTS debt_payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    debt_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (debt_id) REFERENCES debts(id) ON DELETE CASCADE,
    INDEX idx_debt (debt_id)
);

-- Insert default categories (only if they don't exist)
INSERT IGNORE INTO categories (id, name, type, icon, color, is_default) VALUES
-- Income Categories
(1, 'Salary', 'income', 'Banknote', '#10b981', TRUE),
(2, 'Freelance', 'income', 'Laptop', '#059669', TRUE),
(3, 'Business', 'income', 'Building', '#047857', TRUE),
(4, 'Investments', 'income', 'TrendingUp', '#065f46', TRUE),
(5, 'Other Income', 'income', 'Plus', '#064e3b', TRUE),

-- Expense Categories
(6, 'Food & Dining', 'expense', 'Utensils', '#ef4444', TRUE),
(7, 'Transportation', 'expense', 'Car', '#f97316', TRUE),
(8, 'Shopping', 'expense', 'ShoppingBag', '#eab308', TRUE),
(9, 'Entertainment', 'expense', 'Film', '#8b5cf6', TRUE),
(10, 'Bills & Utilities', 'expense', 'Receipt', '#06b6d4', TRUE),
(11, 'Healthcare', 'expense', 'Heart', '#ec4899', TRUE),
(12, 'Education', 'expense', 'GraduationCap', '#3b82f6', TRUE),
(13, 'Travel', 'expense', 'Plane', '#10b981', TRUE),
(14, 'Insurance', 'expense', 'Shield', '#6366f1', TRUE),
(15, 'Other Expenses', 'expense', 'Minus', '#64748b', TRUE);
