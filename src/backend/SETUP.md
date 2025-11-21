# BadyetMate Backend Setup Guide

## Prerequisites
- XAMPP installed (Apache + MySQL/MariaDB)
- PHP 7.4 or higher
- MySQL 5.7 or higher

## Step 1: Database Setup

1. **Start XAMPP Services:**
   - Open XAMPP Control Panel
   - Start Apache and MySQL

2. **Create Database:**
   - Open phpMyAdmin (http://localhost/phpmyadmin)
   - Click "New" to create a new database
   - Name it: `badyetmate_db`
   - Click "Create"

3. **Import Schema:**
   - Select the `badyetmate_db` database
   - Click "Import" tab
   - Choose file: `backend/database/schema.sql`
   - Click "Go"
   - Verify all tables are created successfully

## Step 2: Configure Backend

1. **Place Files:**
   - Copy the entire project to: `C:\xampp\htdocs\badyetmate\`
   - Your backend should be at: `C:\xampp\htdocs\badyetmate\backend\`

2. **Test Database Connection:**
   - Open browser: http://localhost/badyetmate/backend/api/test-connection.php
   - You should see:
     ```json
     {
       "success": true,
       "message": "Database connection successful",
       "timestamp": "2024-01-01 12:00:00",
       "php_version": "8.x.x",
       "mysql_version": "x.x.x"
     }
     ```

## Step 3: Test API Endpoints

### Test User Registration
```bash
curl -X POST http://localhost/badyetmate/backend/api/auth/register.php \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123"
  }'
```

Expected Response:
```json
{
  "success": true,
  "user": {
    "id": 1,
    "email": "test@example.com",
    "name": "Test User"
  },
  "message": "Registration successful"
}
```

### Test User Login
```bash
curl -X POST http://localhost/badyetmate/backend/api/auth/login.php \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }' \
  -c cookies.txt
```

### Test Get Categories
```bash
curl http://localhost/badyetmate/backend/api/categories/get.php \
  -b cookies.txt
```

## Step 4: Common Issues & Solutions

### Issue: "Database connection failed"
**Solution:**
- Ensure MySQL is running in XAMPP
- Check database credentials in `backend/config/database.php`
- Default is: host=localhost, user=root, password='' (empty)

### Issue: "CORS error" in browser
**Solution:**
- The `cors.php` file should handle this automatically
- If still occurs, check that React app is running on port 3000, 5173, or 8080

### Issue: "Unauthorized" error
**Solution:**
- Ensure you're logged in
- Check that cookies are being sent with requests
- Clear browser cookies and try logging in again

### Issue: Session not persisting
**Solution:**
- Check that `session_start()` is called in `auth.php`
- Verify PHP session settings in `php.ini`
- Check that `session.cookie_samesite` is not set to "Strict"

## Step 5: Verify All Features

### ✅ Authentication
- [ ] Register new account
- [ ] Login with credentials
- [ ] Get user info (/auth/me.php)
- [ ] Logout

### ✅ Budgets
- [ ] Create budget
- [ ] Get all budgets
- [ ] Update budget
- [ ] Delete budget

### ✅ Transactions
- [ ] Create transaction
- [ ] Get all transactions
- [ ] Update transaction
- [ ] Delete transaction

### ✅ Savings Goals
- [ ] Create goal
- [ ] Get all goals
- [ ] Update goal (including status)
- [ ] Delete goal

### ✅ Debts
- [ ] Create debt
- [ ] Get all debts
- [ ] Update debt
- [ ] Add payment to debt
- [ ] Delete debt

### ✅ Settings
- [ ] Update profile (name, email)
- [ ] Change password

## Database Tables

After setup, you should have these tables:
- `users` - User accounts
- `categories` - Income/Expense categories (15 default)
- `budgets` - User budgets with status tracking
- `transactions` - All transactions with completion status
- `savings_goals` - Savings goals with progress tracking
- `debts` - Debt tracking with payment history
- `debt_payments` - Individual debt payments

## Default Categories

The system comes with 15 default categories:

**Income (5):**
1. Salary
2. Freelance
3. Business
4. Investments
5. Other Income

**Expense (10):**
1. Food & Dining
2. Transportation
3. Shopping
4. Entertainment
5. Bills & Utilities
6. Healthcare
7. Education
8. Travel
9. Insurance
10. Other Expenses

## Support

If you encounter any issues:
1. Check the PHP error log: `C:\xampp\php\logs\php_error_log`
2. Check Apache error log: `C:\xampp\apache\logs\error.log`
3. Enable error display in `php.ini`: `display_errors = On`
4. Check MySQL error log in phpMyAdmin

## Security Notes

**For Development:**
- Current setup uses session-based auth
- Passwords are hashed with PHP's `password_hash()`
- CORS allows localhost:3000, :5173, and :8080

**For Production:**
- Change database password
- Use HTTPS
- Update CORS settings to production domain
- Set secure cookie flags
- Enable rate limiting
- Add input sanitization
