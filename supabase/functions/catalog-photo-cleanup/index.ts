// Trusted worker for private Catalog photo cleanup.
// Supabase Edge Gateway must keep JWT verification enabled for this function.
const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    },
  });

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }

  if (request.method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  // The gateway validates this user's JWT (verify_jwt=true). The token is only
  // used as proof that an authenticated app session triggered bounded cleanup.
  if (!request.headers.get("Authorization")?.startsWith("Bearer ")) {
    return json(401, { error: "Authentication required" });
  }

  const projectUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!projectUrl || !serviceKey || !anonKey) {
    return json(500, { error: "Cleanup worker is not configured" });
  }

  const userCheck = await fetch(`${projectUrl}/auth/v1/user`, {
    headers: {
      apikey: anonKey,
      Authorization: request.headers.get("Authorization")!,
    },
  });
  if (!userCheck.ok) {
    return json(401, { error: "Authentication required" });
  }
  const authenticatedUser = await userCheck.json();
  const userId = authenticatedUser?.id;
  if (typeof userId !== "string") {
    return json(401, { error: "Could not resolve authenticated user" });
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

  return json(200, { claimed: jobs.length, completed, retryable });
});
