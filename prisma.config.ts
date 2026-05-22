import dotenv from "dotenv";
import { defineConfig, env } from "prisma/config";

// Load Next.js local environment variables
dotenv.config({ path: ".env.local" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DATABASE_URL"),
  },
});
