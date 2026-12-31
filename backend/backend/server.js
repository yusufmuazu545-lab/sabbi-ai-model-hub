
const http = require("node:http");

const PORT = process.env.PORT || 3000;
const API_URL = process.env.AI_API_URL;
const API_KEY = process.env.AI_API_KEY;

const allowedModels = (
  process.env.ALLOWED_MODELS || ""
).split(",").map(x => x.trim()).filter(Boolean);

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin",
    process.env.ALLOWED_ORIGIN || "null");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }
  if (req.method === "GET" && req.url === "/health") {
  res.writeHead(200);
  return res.end(JSON.stringify({
    status: "online",
    application: "Sabbi AI Model Hub",
    version: "1.0"
  }));
}

if (req.method !== "POST" || req.url !== "/api/chat") {

  if (req.method !== "POST" || req.url !== "/api/chat") {
    res.writeHead(404);
    return res.end(JSON.stringify({ error: "Not found" }));
  }

  if (!API_URL || !API_KEY) {
    res.writeHead(503);
    return res.end(JSON.stringify({
      error: "AI provider is not configured."
    }));
  }

  try {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 20000) throw new Error("Request too large");
    }

    const data = JSON.parse(raw);

    if (!allowedModels.includes(data.model)) {
      res.writeHead(400);
      return res.end(JSON.stringify({
        error: "Model is not allowed."
      }));
    }

    if (!Array.isArray(data.messages) ||
        data.messages.length === 0 ||
        data.messages.length > 20) {
      res.writeHead(400);
      return res.end(JSON.stringify({
        error: "Invalid messages."
      }));
    }

    const upstream = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: data.model,
        messages: data.messages
      })
    });

    const result = await upstream.json();

    res.writeHead(upstream.status);
    res.end(JSON.stringify(result));

  } catch (error) {
    res.writeHead(400);
    res.end(JSON.stringify({
      error: "Request could not be processed."
    }));
  }
});

server.listen(PORT, () => {
  console.log(`Sabbi AI backend running on ${PORT}`);
});
