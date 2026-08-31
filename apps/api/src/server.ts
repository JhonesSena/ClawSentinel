import Fastify from "fastify";
import cors from "@fastify/cors";
import { config } from "./config.js";
import { healthRoutes } from "./routes/health.js";
import { eventRoutes } from "./routes/events.js";
import { evaluationRoutes } from "./routes/evaluate.js";
import { agentRoutes } from "./routes/agents.js";
import { approvalRoutes } from "./routes/approvals.js";
import { snapshotRoutes } from "./routes/snapshots.js";

const app = Fastify({ logger: { level: config.CLAW_SENTINEL_LOG_LEVEL } });

await app.register(cors, {
  origin: true,
  methods: ["GET", "POST", "OPTIONS"],
});

await app.register(healthRoutes);
await app.register(eventRoutes);
await app.register(evaluationRoutes);
await app.register(agentRoutes);
await app.register(approvalRoutes);
await app.register(snapshotRoutes);

app.setErrorHandler((error, _request, reply) => {
  const statusCode = (error as Error & { statusCode?: number }).statusCode ?? 500;
  const expose = statusCode < 500;
  reply.code(statusCode).send({
    error: expose ? error.message : "internal_error",
  });
});

await app.listen({ host: config.CLAW_SENTINEL_HOST, port: config.CLAW_SENTINEL_PORT });
