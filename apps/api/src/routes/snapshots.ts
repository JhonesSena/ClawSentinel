import type { FastifyInstance } from "fastify";
import { assertApiKey } from "../auth.js";
import { db } from "../db.js";

export async function snapshotRoutes(app: FastifyInstance) {
  app.post("/v1/snapshots/openclaw", { preHandler: assertApiKey }, async (request, reply) => {
    const [result] = await db.execute<any>(
      `INSERT INTO runtime_snapshots (source, payload) VALUES ('openclaw', ?)`,
      [JSON.stringify(request.body ?? {})],
    );
    return reply.code(201).send({ ok: true, snapshotId: Number(result.insertId) });
  });
}
