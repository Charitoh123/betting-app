const express = require("express");
const fs = require("fs");

const app = express();
const PORT = 5000;

app.use(express.json());
app.use(express.static("public"));

const DB_FILE = "db.json";

let db = { users: [], withdrawals: [], transactions: [] };

if (fs.existsSync(DB_FILE)) {
  db = JSON.parse(fs.readFileSync(DB_FILE));
}

function saveDB() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

/* INIT ADMIN */
if (!db.users.find(u => u.username === "admin")) {
  db.users.push({
    username: "admin",
    password: "admin123",
    balance: 0,
    isAdmin: true
  });
  saveDB();
}

/* ROOT */
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
});

/* AUTH */
app.post("/register", (req, res) => {
  const { username, password } = req.body;

  if (db.users.find(u => u.username === username)) {
    return res.json({ success: false });
  }

  db.users.push({ username, password, balance: 0 });
  saveDB();

  res.json({ success: true });
});

app.post("/login", (req, res) => {
  const user = db.users.find(
    u => u.username === req.body.username &&
         u.password === req.body.password
  );

  if (!user) return res.json({ success: false });

  res.json({ success: true, user });
});

/* BALANCE */
app.post("/balance", (req, res) => {
  const user = db.users.find(u => u.username === req.body.username);
  res.json({ balance: user.balance });
});

/* M-PESA SIMULATION (DEPOSIT) */
app.post("/deposit", (req, res) => {
  const { username, amount } = req.body;
  const user = db.users.find(u => u.username === username);

  setTimeout(() => {
    user.balance += Number(amount);

    db.transactions.push({
      type: "mpesa deposit",
      username,
      amount,
      date: new Date()
    });

    saveDB();
  }, 2000); // simulate delay

  res.json({ success: true, message: "M-Pesa request sent..." });
});

/* WITHDRAW */
app.post("/withdraw", (req, res) => {
  const { username, amount } = req.body;
  const user = db.users.find(u => u.username === username);

  if (user.balance < amount) {
    return res.json({ success: false });
  }

  db.withdrawals.push({
    id: Date.now(),
    username,
    amount,
    status: "pending"
  });

  saveDB();
  res.json({ success: true, message: "Withdraw request sent" });
});

/* LIVE ODDS */
app.get("/odds", (req, res) => {
  const odds = (Math.random() * 3 + 1).toFixed(2);
  res.json({ odds });
});

/* BET */
app.post("/bet", (req, res) => {
  const { username, amount, odds } = req.body;
  const user = db.users.find(u => u.username === username);

  if (user.balance < amount) return res.json({ success: false });

  const win = Math.random() < 0.5;

  if (win) user.balance += amount * odds;
  else user.balance -= amount;

  db.transactions.push({
    type: "bet",
    username,
    amount,
    result: win ? "win" : "lose"
  });

  saveDB();

  res.json({ result: win ? "win" : "lose", balance: user.balance });
});

/* TRANSACTIONS */
app.post("/transactions", (req, res) => {
  const userTx = db.transactions.filter(
    t => t.username === req.body.username
  );
  res.json(userTx);
});

/* ADMIN */
app.get("/admin", (req, res) => {
  res.send(`
    <h1>Admin</h1>
    ${db.withdrawals.map(w => `
      <p>${w.username} - ${w.amount} - ${w.status}
      <button onclick="approve(${w.id})">Approve</button></p>
    `).join("")}
    <script>
    function approve(id){
      fetch("/admin/approve", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id})
      }).then(()=>location.reload());
    }
    </script>
  `);
});

app.post("/admin/approve", (req, res) => {
  const reqW = db.withdrawals.find(w => w.id == req.body.id);
  const user = db.users.find(u => u.username === reqW.username);

  user.balance -= reqW.amount;
  reqW.status = "approved";

  saveDB();
  res.json({ success: true });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Server running on port " + PORT);
});
