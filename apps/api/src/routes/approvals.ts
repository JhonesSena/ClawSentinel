import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { assertApiKey } from "../auth.js";
import { db } from "../db.js";

export async function approvalRoutes(app: FastifyInstance) {
  app.get("/v1/approvals", { preHandler: assertApiKey }, async () => {
    const [rows] = await db.query(
      `SELECT ap.id, a.agent_key, ap.session_key, ap.run_id, ap.action, ap.tool,
              ap.risk_level, ap.status, ap.created_at, ap.decided_at
         FROM approvals ap
         JOIN agents a ON a.id = ap.agent_id
        ORDER BY FIELD(ap.status, 'pending','approved','rejected','expired'), ap.id DESC
        LIMIT 200`,
    );
    return rows;
  });

  app.post("/v1/approvals/:id/decision", { preHandler: assertApiKey }, async (request, reply) => {
    const { id } = z.object({ id: z.coerce.number().int().positive() }).parse(request.params);
    const body = z.object({
      decision: z.enum(["approved", "rejected"]),
      decidedBy: z.string().min(1).max(120),
      note: z.string().max(1000).optional(),
    }).parse(request.body);

    const [result] = await db.execute<any>(
      `UPDATE approvals
          SET status = ?, decided_by = ?, decision_note = ?, decided_at = NOW()
        WHERE id = ? AND status = 'pending'`,
      [body.decision, body.decidedBy, body.note ?? null, id],
    );

    if (!result.affectedRows) return reply.code(409).send({ error: "approval_not_pending" });
    return { ok: true, id, status: body.decision };
  });
}
