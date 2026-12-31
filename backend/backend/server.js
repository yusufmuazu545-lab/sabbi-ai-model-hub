const http = require("node:http");

const PORT = process.env.PORT || 3000;
const API_URL = process.env.AI_API_URL;
const API_KEY = process.env.AI_API_KEY;
const MODEL = process.env.AI_MODEL;

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader(
    "Access-Control-Allow-Origin",
    process.env.ALLOWED_ORIGIN || "*"
  );
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

 if (req.method === "GET" && req.url.split("?")[0].replace(/\/$/, "") === "/health") {
    res.writeHead(200);
    return res.end(JSON.stringify({
      status: "online",
      application: "Sabbi AI Model Hub"
    }));
  }

  if (req.method !== "POST" || req.url !== "/api/chat") {
    res.writeHead(404);
    return res.end(JSON.stringify({ error: "Route not found" }));
  }

  if (!API_URL || !API_KEY || !MODEL) {
    res.writeHead(503);
    return res.end(JSON.stringify({
      error: "AI provider is not configured yet."
    }));
  }

  try {
    let raw = "";

    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 20000) {
        throw new Error("Request too large");
      }
    }

    const data = JSON.parse(raw);
    const message = String(data.message || "").trim();

    if (!message) {
      res.writeHead(400);
      return res.end(JSON.stringify({
        error: "Please enter a message."
      }));
    }

    const upstream = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "user", content: message }]
      })
    });

    const result = await upstream.json();

    if (!upstream.ok) {
      res.writeHead(upstream.status);
      return res.end(JSON.stringify({
        error: result.error?.message || "AI provider request failed."
      }));
    }

    const reply =
      result.choices?.[0]?.message?.content ||
      result.reply ||
      result.message ||
      "The AI provider returned no response.";

    res.writeHead(200);
    res.end(JSON.stringify({ reply }));

  } catch (error) {
    res.writeHead(400);
    res.end(JSON.stringify({
      error: "The request could not be processed."
    }));
  }
});

server.listen(PORT, () => {
  console.log(`Sabbi AI backend running on ${PORT}`);
});
