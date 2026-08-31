import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.string().default("development"),
  CLAW_SENTINEL_HOST: z.string().default("0.0.0.0"),
  CLAW_SENTINEL_PORT: z.coerce.number().int().positive().default(8080),
  CLAW_SENTINEL_API_KEY: z.string().min(12).default("change-me-now"),
  CLAW_SENTINEL_LOG_LEVEL: z.string().default("info"),
  CLAW_SENTINEL_TELEMETRY_MODE: z.enum(["metadata", "extended"]).default("metadata"),
  CLAW_SENTINEL_REPEAT_LIMIT: z.coerce.number().int().positive().default(5),
  CLAW_SENTINEL_REPEAT_WINDOW_SECONDS: z.coerce.number().int().positive().default(60),
  MYSQL_HOST: z.string().default("localhost"),
  MYSQL_PORT: z.coerce.number().int().positive().default(3306),
  MYSQL_DATABASE: z.string().default("clawsentinel"),
  MYSQL_USER: z.string().default("clawsentinel"),
  MYSQL_PASSWORD: z.string().default("change-app-password"),
});

export const config = schema.parse(process.env);
