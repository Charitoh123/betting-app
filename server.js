const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// =====================
// MongoDB Connection
// =====================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log(err));

// =====================
// User Schema
// =====================
const userSchema = new mongoose.Schema({
  username: String,
  password: String,
  balance: { type: Number, default: 1000 }
});

const User = mongoose.model("User", userSchema);

// =====================
// Routes
// =====================

// Test route
app.get("/", (req, res) => {
  res.send("Betting API is running...");
});

// Register
app.post("/register", async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = new User({ username, password });
    await user.save();

    res.json({ message: "User registered", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await User.findOne({ username, password });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    res.json({ message: "Login successful", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Deposit
app.post("/deposit", async (req, res) => {
  const { username, amount } = req.body;

  try {
    const user = await User.findOne({ username });
    user.balance += amount;
    await user.save();

    res.json({ message: "Deposit successful", balance: user.balance });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Place Bet
app.post("/bet", async (req, res) => {
  const { username, amount } = req.body;

  try {
    const user = await User.findOne({ username });

    if (user.balance < amount) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    // Simple win/lose logic
    const win = Math.random() > 0.5;

    if (win) {
      user.balance += amount;
    } else {
      user.balance -= amount;
    }

    await user.save();

    res.json({
      result: win ? "You won!" : "You lost!",
      balance: user.balance
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =====================
// Start Server (IMPORTANT FOR RENDER)
// =====================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
