"use strict";

// Only an explicitly enabled, complete HTTPS campaign is rendered.
function sponsorConfig(env = process.env) {
  if (env.SPONSOR_ENABLED !== "true") return null;
  const name = (env.SPONSOR_NAME || "").trim();
  const message = (env.SPONSOR_MESSAGE || "").trim();
  let url;
  try { url = new URL(env.SPONSOR_URL); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password ||
      !name || name.length > 60 || !message || message.length > 140) return null;
  return { name, message, url: url.href };
}

module.exports = { sponsorConfig };
