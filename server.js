const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

/* =======================
   DATABASE CONNECTION
======================= */
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log("MongoDB error:", err));

/* =======================
   USER MODEL
======================= */
const userSchema = new mongoose.Schema({
  username: { type: String, unique: true },
  email: String,
  password: String,
  balance: { type: Number, default: 0 }
});

const User = mongoose.model("User", userSchema);

/* =======================
   AUTH MIDDLEWARE
======================= */
const auth = (req, res, next) => {
  const token = req.headers["authorization"];
  if (!token) return res.status(401).json({ msg: "No token" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ msg: "Invalid token" });
  }
};

/* =======================
   REGISTER
======================= */
app.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      username,
      email,
      password: hashedPassword
    });

    await user.save();

    res.json({ msg: "User registered" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* =======================
   LOGIN
======================= */
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ msg: "User not found" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ msg: "Invalid password" });

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* =======================
   PROFILE
======================= */
app.get("/profile", auth, async (req, res) => {
  const user = await User.findById(req.user.id).select("-password");
  res.json(user);
});

/* =======================
   DEPOSIT
======================= */
app.post("/deposit", auth, async (req, res) => {
  const { amount } = req.body;

  const user = await User.findById(req.user.id);
  user.balance += amount;

  await user.save();

  res.json({ msg: "Deposit successful", balance: user.balance });
});

/* =======================
   WITHDRAW
======================= */
app.post("/withdraw", auth, async (req, res) => {
  const { amount } = req.body;

  const user = await User.findById(req.user.id);

  if (user.balance < amount) {
    return res.status(400).json({ msg: "Insufficient balance" });
  }

  user.balance -= amount;
  await user.save();

  res.json({ msg: "Withdrawal successful", balance: user.balance });
});

/* =======================
   BETTING
======================= */
app.post("/bet", auth, async (req, res) => {
  const { amount } = req.body;

  const user = await User.findById(req.user.id);

  if (user.balance < amount) {
    return res.status(400).json({ msg: "Not enough balance" });
  }

  user.balance -= amount;

  const win = Math.random() > 0.5;

  if (win) {
    const winnings = amount * 2;
    user.balance += winnings;

    await user.save();

    return res.json({
      result: "win",
      winnings,
      balance: user.balance
    });
  } else {
    await user.save();

    return res.json({
      result: "lose",
      balance: user.balance
    });
  }
});

/* =======================
   START SERVER
======================= */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
