export default async function handler(req, res) {
  const clientKey = process.env.TIKTOK_CLIENT_KEY;
  if (!clientKey) return res.status(500).send("Missing TIKTOK_CLIENT_KEY");

  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = req.headers["x-forwarded-proto"] || "https";
  const base = ${proto}://${host};

  const redirect = encodeURIComponent(${base}/auth/tiktok/callback);
  const scope = encodeURIComponent(process.env.TIKTOK_SCOPES || "user.info.basic,user.info.stats,video.list");
  const state = encodeURIComponent(Math.random().toString(36).slice(2));

  const url =
    https://www.tiktok.com/v2/auth/authorize/?client_key=${clientKey} +
    &response_type=code +
    &redirect_uri=${redirect} +
    &scope=${scope} +
    &state=${state};

  res.redirect(url);
}
