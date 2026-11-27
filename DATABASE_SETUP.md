# MySQL Database Setup Guide

## Option 1: Using MySQL Command Line

### Step 1: Open MySQL Command Line
```bash
mysql -u root -p
```
Enter your MySQL password when prompted.

### Step 2: Import the Database Script
Once in MySQL command line:
```bash
source /Users/prachidumyan/Documents/jobPortalNew/job-portal-backend/database.sql
```

Or from your shell (without entering MySQL):
```bash
mysql -u root -p < /Users/prachidumyan/Documents/jobPortalNew/job-portal-backend/database.sql
```

## Option 2: Using MySQL Workbench

1. Open MySQL Workbench
2. Create a new connection or use existing connection
3. Open File → Open SQL Script
4. Navigate to `job-portal-backend/database.sql`
5. Click "Execute" or press `Ctrl+Shift+Enter`

## Option 3: Using Node.js Backend Auto-Setup

The backend automatically creates tables when it first runs:

1. Update your `.env` file with correct MySQL credentials:
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_actual_password
   DB_NAME=job_portal
   DB_PORT=3306
   ```

2. Run the backend:
   ```bash
   cd job-portal-backend
   npm run dev
   ```

The server will:
- ✓ Create the `job_portal` database
- ✓ Create all tables automatically
- ✓ Show "Database tables initialized" in console

## Verify Database Setup

Run this command in MySQL to check tables:
```sql
USE job_portal;
SHOW TABLES;
DESC users;
DESC jobs;
DESC applications;
```

You should see output showing 3 tables with sample data.

## Sample Data Included

The `database.sql` script includes sample data:
- 3 test users (john@example.com, jane@example.com, hr@techcorp.com)
- 3 sample job postings
- Ready to test the application immediately

## If You Need to Reset

To drop and recreate the database:
```bash
mysql -u root -p -e "DROP DATABASE IF EXISTS job_portal; source /Users/prachidumyan/Documents/jobPortalNew/job-portal-backend/database.sql;"
```

Or in MySQL command line:
```sql
DROP DATABASE IF EXISTS job_portal;
source /path/to/database.sql;
```

---

**Next Steps:**
1. Run one of the options above to create the database
2. Update `.env` with your MySQL password
3. Start the backend: `npm run dev`
4. Start the frontend: `npm run dev`
5. Visit http://localhost:5173
