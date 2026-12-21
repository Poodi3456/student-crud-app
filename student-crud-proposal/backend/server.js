require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

// Home check so localhost:4000 isn't a blank error
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Student CRUD API running" });
});

// READ all students
app.get("/api/students", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM students ORDER BY id DESC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE student
app.post("/api/students", async (req, res) => {
  const { name, email, course } = req.body;
  if (!name || !email || !course) {
    return res.status(400).json({ error: "name, email, and course are required" });
  }
  try {
    const [result] = await db.query(
      "INSERT INTO students (name, email, course) VALUES (?, ?, ?)",
      [name, email, course]
    );
    res.status(201).json({ id: result.insertId, name, email, course });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Email already exists" });
    }
    res.status(500).json({ error: err.message });
  }
});

// UPDATE student
app.put("/api/students/:id", async (req, res) => {
  const { id } = req.params;
  const { name, email, course } = req.body;
  try {
    const [result] = await db.query(
      "UPDATE students SET name = ?, email = ?, course = ? WHERE id = ?",
      [name, email, course, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Student not found" });
    }
    res.json({ id: Number(id), name, email, course });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Email already exists" });
    }
    res.status(500).json({ error: err.message });
  }
});

// DELETE student
app.delete("/api/students/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await db.query("DELETE FROM students WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Student not found" });
    }
    res.json({ deleted: true, id: Number(id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 4000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});