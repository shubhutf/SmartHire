const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { registerUser, loginUser } = require("./auth");
const apiRoutes = require("./routes");

const app = express();
const PORT = process.env.PORT || 4000;

// Enable Cross-Origin requests from the frontend dev server
app.use(cors());

// Body parsing middleware
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Auth Routes (Public)
app.post("/api/auth/register", registerUser);
app.post("/api/auth/login", loginUser);

// Main Core API Router (Protected/Public depending on resource)
app.use("/api", apiRoutes);

// Server check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    service: "SmartHire Node API Backend",
    timestamp: new Date()
  });
});

// Serve frontend static build files if running in production mode
const clientBuildPath = path.join(__dirname, "../frontend/dist");
app.use(express.static(clientBuildPath));

// For SPA routing, direct all unmatched requests back to index.html in production
app.get("*", (req, res) => {
  res.sendFile(path.join(clientBuildPath, "index.html"), (err) => {
    // If client build doesn't exist, return a friendly api message
    if (err) {
      res.status(200).json({
        message: "SmartHire Core Backend is running. Frontend bundle is not built yet (Run 'npm run build' inside frontend directory)."
      });
    }
  });
});

// Run server
app.listen(PORT, "127.0.0.1", () => {
  console.log("====================================================");
  console.log(`SmartHire Express Service running at http://127.0.0.1:${PORT}`);
  console.log("====================================================");
});
