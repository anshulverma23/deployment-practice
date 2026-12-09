const express = require("express");
const { pool } = require("../config/db");
const requireAuth = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const [tasks] = await pool.execute(
      "SELECT id, title, description, status, created_at, updated_at FROM tasks WHERE user_id = ? ORDER BY created_at DESC",
      [req.user.id]
    );
    res.json({ tasks });
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    const title = String(req.body.title || "").trim();
    const description = String(req.body.description || "").trim();
    if (!title || title.length > 180) {
      return res.status(400).json({ message: "Task title is required (maximum 180 characters)." });
    }
    const [result] = await pool.execute(
      "INSERT INTO tasks (user_id, title, description) VALUES (?, ?, ?)",
      [req.user.id, title, description || null]
    );
    const [rows] = await pool.execute(
      "SELECT id, title, description, status, created_at, updated_at FROM tasks WHERE id = ? AND user_id = ?",
      [result.insertId, req.user.id]
    );
    res.status(201).json({ task: rows[0] });
  } catch (error) { next(error); }
});

router.put("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid task ID." });

    const [existing] = await pool.execute(
      "SELECT id, title, description, status FROM tasks WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (!existing.length) return res.status(404).json({ message: "Task not found." });

    const title = req.body.title === undefined ? existing[0].title : String(req.body.title).trim();
    const description = req.body.description === undefined ? existing[0].description : String(req.body.description).trim();
    const status = req.body.status === undefined ? existing[0].status : req.body.status;

    if (!title || title.length > 180) return res.status(400).json({ message: "Task title is required (maximum 180 characters)." });
    if (!["pending", "completed"].includes(status)) return res.status(400).json({ message: "Invalid task status." });

    await pool.execute(
      "UPDATE tasks SET title = ?, description = ?, status = ? WHERE id = ? AND user_id = ?",
      [title, description || null, status, id, req.user.id]
    );
    const [rows] = await pool.execute(
      "SELECT id, title, description, status, created_at, updated_at FROM tasks WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    res.json({ task: rows[0] });
  } catch (error) { next(error); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid task ID." });
    const [result] = await pool.execute(
      "DELETE FROM tasks WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Task not found." });
    res.json({ message: "Task deleted." });
  } catch (error) { next(error); }
});

module.exports = router;
