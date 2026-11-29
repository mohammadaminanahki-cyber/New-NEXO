require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "پیام خالی است." });
    }

    if (!process.env.XAI_API_KEY) {
      return res.status(500).json({ error: "API Key تنظیم نشده است." });
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-20).filter(
          m =>
            m &&
            ["user", "assistant"].includes(m.role) &&
            typeof m.content === "string"
        )
      : [];

    const messages = [
      {
        role: "system",
        content: "You are NEXO, a helpful AI assistant. Reply in the user's language."
      },
      ...safeHistory,
      { role: "user", content: message }
    ];

    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.XAI_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.XAI_MODEL || "grok-4.1",
        messages,
        temperature: 0.7
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("xAI API error:", data);
      return res.status(response.status).json({
        error: data.error?.message || "خطا در اتصال به هوش مصنوعی"
      });
    }

    res.json({
      reply: data.choices?.[0]?.message?.content || "پاسخی دریافت نشد."
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "خطای سرور NEXO" });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`NEXO running on port ${PORT}`);
});
