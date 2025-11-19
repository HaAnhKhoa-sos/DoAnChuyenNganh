// src/server/server.js
import express from "express";
import cors from "cors";
import morgan from "morgan";
import aiRoute from "./aiRoute.js";
import "dotenv/config"; // nếu bạn dùng .env để chứa OPENAI_API_KEY

const app = express();
const PORT = process.env.PORT || 3001;

// 👇 RẤT QUAN TRỌNG: middleware parse JSON body
app.use(express.json());

// Cho phép CORS (frontend gọi tới)
app.use(
  cors({
    origin: "*", // dev thì mở thoải mái, sau này có thể siết lại
  })
);

// Log request
app.use(morgan("dev"));

// Health check
app.get("/healthz", (req, res) => {
  res.json({ ok: true, ts: Date.now() });
});

// Mount route AI
app.use("/api/ai", aiRoute);

// Start server
app.listen(PORT, () => {
  console.log(`AI backend listening on port ${PORT}`);
});
