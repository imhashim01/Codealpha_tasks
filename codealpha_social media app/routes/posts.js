const express = require("express");
const db = require("../db/database");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const POST_SELECT = `
  SELECT p.*, u.username, u.avatar_color,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) as like_count,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count,
    EXISTS(SELECT 1 FROM likes l2 WHERE l2.post_id = p.id AND l2.user_id = ?) as liked_by_me
  FROM posts p JOIN users u ON u.id = p.user_id
`;

// Feed: your own posts + posts from people you follow
router.get("/feed", requireAuth, (req, res) => {
  const posts = db
    .prepare(
      `${POST_SELECT}
       WHERE p.user_id = ?
          OR p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)
       ORDER BY p.created_at DESC LIMIT 100`
    )
    .all(req.session.userId, req.session.userId, req.session.userId);
  res.json({ posts });
});

router.post("/", requireAuth, (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: "Post content can't be empty." });
  }
  if (content.length > 500) {
    return res.status(400).json({ error: "Posts are limited to 500 characters." });
  }
  const info = db
    .prepare("INSERT INTO posts (user_id, content) VALUES (?, ?)")
    .run(req.session.userId, content.trim());
  const post = db.prepare(POST_SELECT + " WHERE p.id = ?").get(req.session.userId, info.lastInsertRowid);
  res.status(201).json({ post });
});

router.delete("/:id", requireAuth, (req, res) => {
  const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found." });
  if (post.user_id !== req.session.userId) {
    return res.status(403).json({ error: "You can only delete your own posts." });
  }
  db.prepare("DELETE FROM posts WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

router.post("/:id/like", requireAuth, (req, res) => {
  const post = db.prepare("SELECT id FROM posts WHERE id = ?").get(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found." });
  db.prepare("INSERT OR IGNORE INTO likes (post_id, user_id) VALUES (?, ?)").run(
    req.params.id,
    req.session.userId
  );
  const likeCount = db.prepare("SELECT COUNT(*) c FROM likes WHERE post_id = ?").get(req.params.id).c;
  res.json({ likeCount, liked: true });
});

router.post("/:id/unlike", requireAuth, (req, res) => {
  db.prepare("DELETE FROM likes WHERE post_id = ? AND user_id = ?").run(req.params.id, req.session.userId);
  const likeCount = db.prepare("SELECT COUNT(*) c FROM likes WHERE post_id = ?").get(req.params.id).c;
  res.json({ likeCount, liked: false });
});

router.get("/:id/comments", (req, res) => {
  const comments = db
    .prepare(
      `SELECT c.*, u.username, u.avatar_color FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.post_id = ? ORDER BY c.created_at ASC`
    )
    .all(req.params.id);
  res.json({ comments });
});

router.post("/:id/comments", requireAuth, (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: "Comment can't be empty." });
  }
  const post = db.prepare("SELECT id FROM posts WHERE id = ?").get(req.params.id);
  if (!post) return res.status(404).json({ error: "Post not found." });

  const info = db
    .prepare("INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)")
    .run(req.params.id, req.session.userId, content.trim().slice(0, 300));
  const comment = db
    .prepare(
      `SELECT c.*, u.username, u.avatar_color FROM comments c
       JOIN users u ON u.id = c.user_id WHERE c.id = ?`
    )
    .get(info.lastInsertRowid);
  res.status(201).json({ comment });
});

router.delete("/comments/:id", requireAuth, (req, res) => {
  const comment = db.prepare("SELECT * FROM comments WHERE id = ?").get(req.params.id);
  if (!comment) return res.status(404).json({ error: "Comment not found." });
  if (comment.user_id !== req.session.userId) {
    return res.status(403).json({ error: "You can only delete your own comments." });
  }
  db.prepare("DELETE FROM comments WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
