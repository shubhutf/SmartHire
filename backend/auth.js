const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { dbGet, dbRun } = require("./database");

const JWT_SECRET = process.env.JWT_SECRET || "smarthire_super_secret_secure_key_12345!";

// Middleware to authenticate JWT tokens and secure API routes
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Format: "Bearer <token>"

  if (!token) {
    return res.status(401).json({ status: "error", message: "Access token is missing." });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ status: "error", message: "Access token is invalid or expired." });
    }
    req.user = user;
    next();
  });
};

// Register controller
const registerUser = async (req, res) => {
  const { username, email, password, role } = req.body;

  if (!username || !email || !password || !role) {
    return res.status(400).json({ status: "error", message: "All fields are required." });
  }

  if (role !== "recruiter" && role !== "candidate") {
    return res.status(400).json({ status: "error", message: "Invalid role value. Must be 'recruiter' or 'candidate'." });
  }

  try {
    // Check if user already exists
    const existingUser = await dbGet("SELECT * FROM users WHERE username = ? OR email = ?", [username, email]);
    if (existingUser) {
      return res.status(400).json({ status: "error", message: "Username or Email already registered." });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save user
    const result = await dbRun(
      "INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)",
      [username, email, hashedPassword, role]
    );

    // Create token
    const token = jwt.sign({ id: result.id, username, role }, JWT_SECRET, { expiresIn: "24h" });

    return res.status(201).json({
      status: "success",
      message: "User registered successfully.",
      token,
      user: { id: result.id, username, email, role },
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({ status: "error", message: "Internal server error during registration." });
  }
};

// Login controller
const loginUser = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ status: "error", message: "Username and password are required." });
  }

  try {
    // Fetch user
    const user = await dbGet("SELECT * FROM users WHERE username = ?", [username]);
    if (!user) {
      return res.status(401).json({ status: "error", message: "Invalid username or password." });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ status: "error", message: "Invalid username or password." });
    }

    // Generate JWT
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: "24h" });

    return res.json({
      status: "success",
      message: "Login successful.",
      token,
      user: { id: user.id, username: user.username, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ status: "error", message: "Internal server error during login." });
  }
};

module.exports = {
  authenticateToken,
  registerUser,
  loginUser,
};
