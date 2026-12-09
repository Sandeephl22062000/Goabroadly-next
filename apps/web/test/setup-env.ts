// Runs before each test file: point Prisma at the test database before anything imports it.
import { testDatabaseUrl } from "@ga/db/testing";

process.env.DATABASE_URL = testDatabaseUrl();
