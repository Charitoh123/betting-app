const mongoose = require("mongoose");

mongoose.connect("mongodb+srv://Charitoh:hezron123@cluster0.8yksfj5.mongodb.net/bettingapp")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log("DB ERROR:", err));
