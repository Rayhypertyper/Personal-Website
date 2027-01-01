import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const dist = resolve(root, "dist");
const server = resolve(dist, "server");

// GitHub Pages serves static files only, so the Worker's __SITE_ORIGIN__
// replacement never runs there. Write each route's own entry document with its
// title, description, canonical URL and social tags. Override with SITE_ORIGIN.
const siteOrigin = (process.env.SITE_ORIGIN ?? "https://rayxu.dev").replace(/\/+$/, "");
const routes = [
  {
    path: "original",
    title: "Ray Xu | Software Developer",
    description: "Ray Xu's software portfolio.",
  },
  {
    path: "projects",
    title: "Projects | Ray Xu",
    description:
      "Computer vision, machine learning and full-stack projects by Ray Xu, including Invisiboard and AirCAD.",
  },
  {
    path: "keyboard",
    illustrated: true,
    title: "Invisiboard | Ray Xu",
    description:
      "Invisiboard, an end-to-end machine learning system that detects and recognizes keystrokes using a webcam.",
  },
  {
    path: "aircad",
    illustrated: true,
    title: "AirCAD | Ray Xu",
    description: "AirCAD, a hand gesture and pen controlled CAD app by Ray Xu.",
  },
  {
    path: "minimal",
    title: "Ray Xu",
    description: "What Ray Xu is doing currently, lately and usually.",
  },
];

const setMeta = (html, key, value) => {
  const tag = new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*(")`);
  if (tag.test(html)) return html.replace(tag, (_, start, end) => `${start}${value}${end}`);
  const attribute = key.startsWith("og:") ? "property" : "name";
  return html.replace("</head>", `  <meta ${attribute}="${key}" content="${value}" />\n</head>`);
};

const template = await readFile(resolve(dist, "client", "index.html"), "utf8");

const illustrated = await readFile(resolve(dist, "client", "preview", "index.html"), "utf8");
const publicPortfolio = illustrated.replace(/^.*<meta name="robots".*\n/m, "");

for (const { path, title, description, illustrated } of routes) {
  const url = `${siteOrigin}/${path ? `${path}/` : ""}`;
  let html = (illustrated ? publicPortfolio : template)
    .replaceAll("__SITE_ORIGIN__", siteOrigin)
    .replace(
      /<title>[^<]*<\/title>/,
      `<title>${title}</title>\n  <link rel="canonical" href="${url}" />\n  <meta property="og:url" content="${url}" />`,
    );
  html = setMeta(html, "description", description);
  html = setMeta(html, "og:title", title);
  html = setMeta(html, "og:description", description);
  html = setMeta(html, "twitter:title", title);
  html = setMeta(html, "twitter:description", description);

  if (illustrated) {
    html = html.replace('<html lang="en">', '<html lang="en" style="background: #090a0c">');
    html = setMeta(html, "og:type", "website");
    html = setMeta(html, "og:image", `${siteOrigin}/og-integrated.png`);
    html = setMeta(html, "twitter:card", "summary_large_image");
    html = setMeta(html, "twitter:image", `${siteOrigin}/og-integrated.png`);
  }

  const directory = resolve(dist, "client", path);
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, "index.html"), html);
}

const homepage = publicPortfolio
  .replace("<title>Ray Xu — Software Engineer · Design preview</title>",
    `<title>Ray Xu | Software Engineer</title>\n    <link rel="canonical" href="${siteOrigin}/" />`);
await writeFile(resolve(dist, "client", "index.html"), homepage);

const worker = `
const CONTACT_RECIPIENT = "your.email@example.com";
const CONTACT_SENDER = "onboarding@resend.dev";
const RESEND_ENDPOINT = "https://api.resend.com/emails";

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
    },
  });

const escapeHtml = (value) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

const handleContactRequest = async (request, env) => {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const apiKey = env.RESEND_API_KEY?.trim();
  if (
    !apiKey ||
    apiKey === "re_xxxxxxxxx" ||
    CONTACT_RECIPIENT === "your.email@example.com"
  ) {
    return jsonResponse({ error: "Contact delivery is not configured." }, 503);
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid request body." }, 400);
  }

  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const email = typeof input?.email === "string" ? input.email.trim() : "";
  const message =
    typeof input?.message === "string" ? input.message.trim() : "";

  if (
    name.length < 2 ||
    name.length > 120 ||
    !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) ||
    email.length > 320 ||
    message.length > 5000
  ) {
    return jsonResponse({ error: "Please check the form fields." }, 400);
  }

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMessage = escapeHtml(message).replace(/\\r?\\n/g, "<br />");

  try {
    const resendResponse = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: CONTACT_SENDER,
        to: CONTACT_RECIPIENT,
        reply_to: email,
        subject: "Portfolio message from " + name,
        html:
          '<p><strong>Name:</strong> ' +
          safeName +
          '</p><p><strong>Email:</strong> <a href="mailto:' +
          safeEmail +
          '">' +
          safeEmail +
          '</a></p><p><strong>Message:</strong></p><p>' +
          safeMessage +
          '</p>',
      }),
    });

    if (!resendResponse.ok) {
      console.error("Resend request failed with status", resendResponse.status);
      return jsonResponse({ error: "Email delivery failed." }, 502);
    }
  } catch (error) {
    console.error("Resend request could not be completed", error);
    return jsonResponse({ error: "Email delivery failed." }, 502);
  }

  return jsonResponse({ ok: true });
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/contact") {
      return handleContactRequest(request, env);
    }

    const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
    const assetResponse = await env.ASSETS.fetch(
      new Request(new URL(pathname, request.url), request),
    );

    if (pathname !== "/index.html" || request.method === "HEAD") {
      return assetResponse;
    }

    return new Response(
      (await assetResponse.text()).replaceAll("__SITE_ORIGIN__", url.origin),
      {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers: assetResponse.headers,
      },
    );
  },
};
`;

await rm(server, { recursive: true, force: true });
await mkdir(server, { recursive: true });
await writeFile(resolve(server, "index.js"), worker.trimStart());
