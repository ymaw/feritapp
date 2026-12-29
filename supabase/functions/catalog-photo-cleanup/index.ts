// Trusted worker for private Catalog photo cleanup.
// User-triggered runs require a valid Supabase access token.
// Scheduled runs require a short-lived HMAC-SHA256 signature verified in Postgres.
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-timestamp, x-signature",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    },
  });

const MAX_SCHEDULED_REQUEST_AGE_SECONDS = 300;

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-timestamp, x-signature",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }

  if (request.method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  const projectUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!projectUrl || !serviceKey || !anonKey) {
    return json(500, { error: "Cleanup worker is not configured" });
  }

  const serviceHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };

  const rpc = async (name: string, body: Record<string, unknown>) => {
    const response = await fetch(`${projectUrl}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: serviceHeaders,
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      throw new Error(`RPC ${name} failed with HTTP ${response.status}`);
    }
    const payload = await response.text();
    return payload ? JSON.parse(payload) : null;
  };

  const timestamp = request.headers.get("x-timestamp");
  const signature = request.headers.get("x-signature");
  const isScheduled = timestamp !== null || signature !== null;
  let userId: string | null = null;

  if (isScheduled) {
    // A scheduled request has no JWT. Verify its signed, fixed payload against
    // the secret held in Vault; the secret itself never enters pg_net's queue.
    if (
      !timestamp ||
      !/^\d{10,12}$/.test(timestamp) ||
      !signature ||
      !/^[0-9a-f]{64}$/i.test(signature)
    ) {
      return json(403, { error: "Forbidden" });
    }

    const age = Math.abs(Date.now() / 1000 - Number(timestamp));
    if (!Number.isFinite(age) || age > MAX_SCHEDULED_REQUEST_AGE_SECONDS) {
      return json(403, { error: "Forbidden" });
    }

    const rawBody = await request.text();
    if (rawBody !== "{}") {
      return json(400, { error: "Invalid scheduled payload" });
    }

    try {
      const valid = await rpc("verify_catalog_cleanup_cron_signature", {
        p_timestamp: timestamp,
        p_signature: signature,
        p_body: rawBody,
      });
      if (valid !== true) {
        return json(403, { error: "Forbidden" });
      }
    } catch {
      return json(503, { error: "Could not verify scheduled request" });
    }
  } else {
    // verify_jwt is disabled at the gateway so the signed scheduler can reach
    // this endpoint. User-triggered calls are still independently verified
    // against Supabase Auth before any cleanup RPC is invoked.
    const authorization = request.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) {
      return json(401, { error: "Authentication required" });
    }

    const userCheck = await fetch(`${projectUrl}/auth/v1/user`, {
      headers: {
        apikey: anonKey,
        Authorization: authorization,
      },
    });
    if (!userCheck.ok) {
      return json(401, { error: "Authentication required" });
    }
    const authenticatedUser = await userCheck.json();
    if (typeof authenticatedUser?.id !== "string") {
      return json(401, { error: "Could not resolve authenticated user" });
    }
    userId = authenticatedUser.id;
  }

  let jobs: Array<{
    id: string;
    storage_path: string;
  }>;

  try {
    jobs = await rpc("claim_catalog_photo_deletion_jobs", {
      p_limit: 20,
      p_user_id: userId,
    });
  } catch {
    return json(503, { error: "Could not claim cleanup jobs" });
  }

  let completed = 0;
  let retryable = 0;

  for (const job of jobs) {
    try {
      const removal = await fetch(
        `${projectUrl}/storage/v1/object/catalogo-prendas`,
        {
          method: "DELETE",
          headers: serviceHeaders,
          body: JSON.stringify({ prefixes: [job.storage_path] }),
        },
      );

      if (!removal.ok) {
        throw new Error(`Storage removal failed with HTTP ${removal.status}`);
      }

      await rpc("complete_catalog_photo_deletion_job", {
        p_job_id: job.id,
      });
      completed += 1;
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : "Storage cleanup failed";
      try {
        await rpc("fail_catalog_photo_deletion_job", {
          p_job_id: job.id,
          p_error: message.slice(0, 1000),
        });
      } catch {
        // Keep the job in processing; the database reclaims stale claims.
      }
      retryable += 1;
    }
  }

  return json(200, {
    mode: isScheduled ? "scheduled" : "user",
    claimed: jobs.length,
    completed,
    retryable,
  });
});
