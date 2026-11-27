# MySQL Commands

Use the environment variables from your local \.env file. The password prompt keeps credentials out of shell history.

```bash
mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p "$DB_NAME"
```

Useful commands after connecting:

```sql
SHOW TABLES;
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM jobs;
SELECT COUNT(*) FROM applications;
```

To back up the database, use your database provider's secure backup feature or a local client configured with the same environment variables.
