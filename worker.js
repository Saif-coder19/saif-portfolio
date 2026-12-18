function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function clean(value, max) {
  return typeof value === "string"
    ? value.trim().replace(/[<>]/g, "").slice(0, max)
    : "";
}

async function handleContact(request, env) {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  const origin = request.headers.get("Origin");
  const url = new URL(request.url);
  if (origin) {
    try {
      if (new URL(origin).host !== url.host) {
        return json({ error: "Invalid origin." }, 403);
      }
    } catch {
      return json({ error: "Invalid origin." }, 403);
    }
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const name = clean(body.name, 80);
  const email = clean(body.email, 120);
  const message = clean(body.message, 3000);

  if (body.website) return json({ ok: true });

  if (!name || !email || !message || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
    return json({ error: "Please provide a valid name, email, and message." }, 400);
  }

  if (!env.RESEND_API_KEY || !env.CONTACT_EMAIL || !env.FROM_EMAIL) {
    return json({ error: "Contact service is not configured yet." }, 503);
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: env.FROM_EMAIL,
      to: [env.CONTACT_EMAIL],
      reply_to: email,
      subject: `Portfolio contact from ${name}`,
      text: `Name: ${name}\\nEmail: ${email}\\n\\n${message}`
    })
  });

  if (!response.ok) {
    return json({ error: "Email provider rejected the message." }, 502);
  }

  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/contact") {
      return handleContact(request, env);
    }

    return env.ASSETS.fetch(request);
  }
};
