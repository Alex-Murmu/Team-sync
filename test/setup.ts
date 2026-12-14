// Runs before any test imports `@team-sync/config`, which reads process.env at
// module load time. Tests must never touch the development database.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test-secret";
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/team_sync_test";
