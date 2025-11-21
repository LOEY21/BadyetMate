# BadyetMate PHP Backend Setup Guide

This guide will help you set up the BadyetMate PHP backend using XAMPP and MySQL.

## Prerequisites

1. **XAMPP** - Download and install from [https://www.apachefriends.org/](https://www.apachefriends.org/)
2. **Git** (optional) - For version control

## Setup Instructions

### 1. Install XAMPP

1. Download XAMPP for your operating system
2. Install XAMPP with Apache, MySQL, and PHP
3. Start the XAMPP Control Panel

### 2. Start Services

1. Open XAMPP Control Panel
2. Start **Apache** service
3. Start **MySQL** service

### 3. Setup Database

1. Open your web browser and go to `http://localhost/phpmyadmin`
2. Click on "Import" tab
3. Click "Choose File" and select `database/schema.sql` from this backend folder
4. Click "Go" to execute the SQL script
5. This will create the `badyetmate_db` database with all required tables

### 4. Copy Backend Files

1. Copy the entire `backend` folder to your XAMPP `htdocs` directory
   - Windows: `C:\xampp\htdocs\badyetmate\`
   - macOS: `/Applications/XAMPP/htdocs/badyetmate/`
   - Linux: `/opt/lampp/htdocs/badyetmate/`

2. Your folder structure should look like:
   ```
   htdocs/
   └── badyetmate/
       └── backend/
           ├── api/
           ├── config/
           ├── models/
           ├── utils/
           └── database/
   ```

### 5. Configure Database Connection

1. Open `config/database.php`
2. Update the database credentials if needed:
   ```php
   private $host = 'localhost';
   private $db_name = 'badyetmate_db';
   private $username = 'root';
   private $password = ''; // Default XAMPP MySQL password is empty
   ```

### 6. Test the API

1. Open your browser and test the API endpoints:
   - Health check: `http://localhost/badyetmate/backend/api/health.php`
   - Register: `http://localhost/badyetmate/backend/api/auth/register.php`
   - Login: `http://localhost/badyetmate/backend/api/auth/login.php`

### 7. Update Frontend Configuration

1. In your React app, update the API base URL in `/utils/api.ts`:
   ```typescript
   const API_BASE_URL = 'http://localhost/badyetmate/backend/api'
   ```

2. Make sure your React app is running on a different port (e.g., 3000) to avoid conflicts with Apache.

## API Endpoints

### Authentication
- `POST /auth/register.php` - Register new user
- `POST /auth/login.php` - Login user
- `POST /auth/logout.php` - Logout user
- `GET /auth/me.php` - Get current user info

### Transactions
- `GET /transactions/get.php` - Get user transactions
- `POST /transactions/create.php` - Create new transaction
- `PUT /transactions/update.php` - Update transaction
- `DELETE /transactions/delete.php` - Delete transaction

### Budgets
- `GET /budgets/get.php` - Get user budgets
- `POST /budgets/create.php` - Create new budget
- `PUT /budgets/update.php` - Update budget
- `DELETE /budgets/delete.php` - Delete budget

### Categories
- `GET /categories/get.php` - Get categories
- `POST /categories/create.php` - Create new category

## Troubleshooting

### Common Issues

1. **CORS Errors**
   - Make sure the CORS headers are properly set in `config/cors.php`
   - Ensure your React app is running on the allowed origin

2. **Database Connection Issues**
   - Verify MySQL is running in XAMPP
   - Check database credentials in `config/database.php`
   - Ensure the database was created successfully

3. **API Not Working**
   - Check Apache is running on port 80
   - Verify the file paths are correct
   - Check browser network tab for error details

4. **Authentication Issues**
   - Clear browser cookies
   - Check if the token is being set correctly
   - Verify the authentication logic in `utils/auth.php`

### Debugging

1. Enable PHP error reporting by adding to the top of your PHP files:
   ```php
   ini_set('display_errors', 1);
   ini_set('display_startup_errors', 1);
   error_reporting(E_ALL);
   ```

2. Check Apache error logs:
   - Windows: `C:\xampp\apache\logs\error.log`
   - macOS/Linux: `/Applications/XAMPP/logs/error.log`

## Security Considerations

⚠️ **Important**: This backend is for development purposes only. For production:

1. Use environment variables for database credentials
2. Implement proper JWT token validation
3. Add rate limiting
4. Use HTTPS
5. Sanitize all inputs
6. Add proper error handling
7. Use prepared statements (already implemented)

## Next Steps

1. Test all API endpoints with your React frontend
2. Implement additional features as needed
3. Add data validation and error handling
4. Consider adding API documentation

For any issues or questions, please refer to the troubleshooting section or check the PHP/Apache error logs.