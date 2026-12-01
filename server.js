const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");
require("dotenv").config();

const app = express();
app.use(express.json());
app.use(cors());

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log("MongoDB error:", err.message));

const MoviesSchema = new mongoose.Schema({
  name: String,
  video: String,
  dese: String,
  cast: String,
  genre: String,
  cover: String,
  poster: String,
});

const UserSchema = new mongoose.Schema({
  username: String,
  email: String,
  password: String,
});

const MoviesModel = mongoose.model("movies", MoviesSchema);
const UserModel = mongoose.model("users", UserSchema);

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await UserModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: "Incorrect password" });
    }

    res.json({ message: "Login successful" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post("/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const existing = await UserModel.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new UserModel({
      username,
      email,
      password: hashedPassword,
    });

    await user.save();
    res.json({ message: "User added" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("/movies", async (req, res) => {
  try {
    const movies = await MoviesModel.find();
    res.json(movies);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("/movies/search", async (req, res) => {
  try {
    const { q = "", genre = "" } = req.query;
    const filter = {};

    if (q.trim()) {
      const safe = q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(safe, "i");
      filter.$or = [
        { name: regex },
        { genre: regex },
        { cast: regex },
        { dese: regex },
      ];
    }

    if (genre.trim() && genre.trim().toLowerCase() !== "all") {
      const safeGenre = genre.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.genre = new RegExp(safeGenre, "i");
    }

    const results = await MoviesModel.find(filter);
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get("/test", (req, res) => {
  res.send("Test OK");
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});
