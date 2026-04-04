const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();

app.use(express.json());
app.use(cors());

// ================= ENV =================
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = "secretkey";

// ================= DATABASE =================
mongoose.connect(MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log("MongoDB error:", err));

// ================= ROOT ROUTE =================
app.get("/", (req, res) => {
  res.send("Betting API is running...");
});

// ================= USER MODEL =================
const userSchema = new mongoose.Schema({
  username: String,
  password: String,
  balance: { type: Number, default: 0 }
});

const User = mongoose.model("User", userSchema);

// ================= REGISTER =================
app.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      username,
      password: hashedPassword
    });

    await user.save();

    res.json({ message: "User registered" });
  } catch (err) {
    res.status(500).json(err);
  }
});

// ================= LOGIN =================
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Wrong password" });

    const token = jwt.sign({ id: user._id }, JWT_SECRET);

    res.json({ token, user });
  } catch (err) {
    res.status(500).json(err);
  }
});

// ================= AUTH MIDDLEWARE =================
const auth = async (req, res, next) => {
  const token = req.header("Authorization");

  if (!token) return res.status(401).json({ message: "No token" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = await User.findById(decoded.id);
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};

// ================= DEPOSIT =================
app.post("/deposit", auth, async (req, res) => {
  const { amount } = req.body;

  req.user.balance += amount;
  await req.user.save();

  res.json({ balance: req.user.balance });
});

// ================= WITHDRAW =================
app.post("/withdraw", auth, async (req, res) => {
  const { amount } = req.body;

  if (req.user.balance < amount) {
    return res.status(400).json({ message: "Insufficient funds" });
  }

  req.user.balance -= amount;
  await req.user.save();

  res.json({ balance: req.user.balance });
});

// ================= BET =================
app.post("/bet", auth, async (req, res) => {
  const { amount } = req.body;

  if (req.user.balance < amount) {
    return res.status(400).json({ message: "Not enough balance" });
  }

  const win = Math.random() > 0.5;

  if (win) {
    req.user.balance += amount;
  } else {
    req.user.balance -= amount;
  }

  await req.user.save();

  res.json({
    result: win ? "win" : "lose",
    balance: req.user.balance
  });
});

// ================= START SERVER =================
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
