import db from "../db.server";
import { shopifyConfigured } from "../services/env.server";

export async function loader() {
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({
      ok: true,
      shopifyConfigured: shopifyConfigured(),
    });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
