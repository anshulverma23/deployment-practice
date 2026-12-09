require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { initializeDatabase } = require("./config/db");
const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/tasks");

const app = express();
const allowedOrigins = new Set([
  process.env.CLIENT_URL,
  "http://localhost:5173"
].filter(Boolean));

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS."));
  }
}));
app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok", service: "task-manager-api" }));
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);

app.use((req, res) => res.status(404).json({ message: "Route not found." }));

app.use((err, req, res, next) => {
  console.error(err);
  if (err.message === "Origin is not allowed by CORS.") {
    return res.status(403).json({ message: "This frontend origin is not allowed." });
  }
  res.status(500).json({
    message: process.env.NODE_ENV === "production" ? "Internal server error." : err.message
  });
});

const PORT = Number(process.env.PORT || 3000);

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set and at least 32 characters long.");
  }
  await initializeDatabase();
  app.listen(PORT, () => console.log(`API running on port ${PORT}`));
}

start().catch(error => {
  console.error("Failed to start API:", error);
  process.exit(1);
});
