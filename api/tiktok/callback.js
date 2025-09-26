import fetch from "node-fetch";

function escapeHTML(s) {
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

export default async function handler(req, res) {
  const { code, error, error_description } = req.query;
  if (error) return res.status(400).send(<h2>Auth error</h2><pre>${escapeHTML(error)}: ${escapeHTML(error_description||"")}</pre>);
  if (!code) return res.status(400).send("Missing code");

  const clientKey = process.env.TIKTOK_CLIENT_KEY;
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET;
  if (!clientKey || !clientSecret) return res.status(500).send("Missing TikTok env vars");

  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = req.headers["x-forwarded-proto"] || "https";
  const base = ${proto}://${host};
  const redirectUri = ${base}/auth/tiktok/callback;

  // Token exchange
  const tokenRes = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_key: clientKey,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri
    })
  });
  const tokenJson = await tokenRes.json();
  if (!tokenRes.ok || !tokenJson.access_token) {
    return res.status(400).send(<h2>Token exchange failed</h2><pre>${escapeHTML(JSON.stringify(tokenJson,null,2))}</pre>);
  }
  const { access_token } = tokenJson;

  // User info
  const meRes = await fetch("https://open.tiktokapis.com/v2/user/info/", {
    headers: { Authorization: Bearer ${access_token} }
  });
  const meJson = await meRes.json();

  // Stats
  const statsRes = await fetch("https://open.tiktokapis.com/v2/user/stats/", {
    headers: { Authorization: Bearer ${access_token} }
  });
  const statsJson = await statsRes.json();

  // Videos
  const videosRes = await fetch("https://open.tiktokapis.com/v2/video/list/", {
    method: "POST",
    headers: {
      Authorization: Bearer ${access_token},
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ max_count: 5 })
  });
  const videosJson = await videosRes.json();

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(<h1>GenieeFeed TikTok Demo</h1><pre>${escapeHTML(JSON.stringify({meJson, statsJson, videosJson}, null, 2))}</pre>);
}
