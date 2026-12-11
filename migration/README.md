# Optional MongoDB → H2 Data Migration

This directory provides a non-destructive migration path from the original MongoDB database to the Spring Boot H2 database.

## 1. Export from MongoDB (Read-Only)
MongoDB data is never modified or deleted:

```bash
MONGO_URI="mongodb://127.0.0.1:27017/expense_tracker" node migration/export-mongo.mjs
```

This creates:
- `migration/output/spendwise-mongo-export.json`
- `migration/output/expenses-backup.csv`

## 2. Import into H2
Start the Spring Boot backend (`cd backend && mvn spring-boot:run`), then run the import endpoint (or import on startup by passing `--app.migration.file=../migration/output/spendwise-mongo-export.json`):

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.arguments="--app.migration.file=../migration/output/spendwise-mongo-export.json"
```

The importer (`com.spendwise.service.MigrationService`):
- Maps legacy MongoDB `ObjectId` user IDs to new H2 `User.id` primary keys
- Skips duplicate emails safely (reuses existing user mapping)
- Preserves expense dates, `BigDecimal` amounts, budgets, category limits, and custom categories
- Verifies imported vs. skipped record counts in the logs / JSON response
