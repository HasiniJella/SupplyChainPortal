import { defineConfig } from "drizzle-kit";
import path from "path";
import dotenv from "dotenv";

const envPath = path.resolve(__dirname, "../../.env");

console.log("envPath =", envPath);

const result = dotenv.config({ path: envPath });

console.log("dotenv result =", result);

console.log("DATABASE_URL =", process.env.DATABASE_URL);

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set");
}

export default defineConfig({
  schema: "./src/schema",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});