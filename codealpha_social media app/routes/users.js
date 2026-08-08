const express = require("express");
const db = require("../db/database");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    bio: u.bio,
    avatarColor: u.avatar_color,
    createdAt: u.created_at,
  };
}

// Get a profile by username, with stats + posts
router.get("/:username", (req, res) => {
  const user = db.prepare("SELECT * FROM users WHERE username = ?").get(req.params.username);
  if (!user) return res.status(404).json({ error: "User not found." });

  const followerCount = db.prepare("SELECT COUNT(*) c FROM follows WHERE following_id = ?").get(user.id).c;
  const followingCount = db.prepare("SELECT COUNT(*) c FROM follows WHERE follower_id = ?").get(user.id).c;
  const postCount = db.prepare("SELECT COUNT(*) c FROM posts WHERE user_id = ?").get(user.id).c;

  let isFollowing = false;
  if (req.session.userId) {
    isFollowing = !!db
      .prepare("SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?")
      .get(req.session.userId, user.id);
  }

  const posts = db
    .prepare(
      `SELECT p.*, u.username, u.avatar_color,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) as like_count,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count,
        EXISTS(SELECT 1 FROM likes l2 WHERE l2.post_id = p.id AND l2.user_id = ?) as liked_by_me
       FROM posts p JOIN users u ON u.id = p.user_id
       WHERE p.user_id = ? ORDER BY p.created_at DESC`
    )
    .all(req.session.userId || 0, user.id);

  res.json({
    user: publicUser(user),
    stats: { followers: followerCount, following: followingCount, posts: postCount },
    isFollowing,
    isMe: req.session.userId === user.id,
    posts,
  });
});

router.put("/me", requireAuth, (req, res) => {
  const { bio } = req.body;
  db.prepare("UPDATE users SET bio = ? WHERE id = ?").run((bio || "").slice(0, 280), req.session.userId);
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.session.userId);
  res.json({ user: publicUser(user) });
});

router.post("/:username/follow", requireAuth, (req, res) => {
  const target = db.prepare("SELECT * FROM users WHERE username = ?").get(req.params.username);
  if (!target) return res.status(404).json({ error: "User not found." });
  if (target.id === req.session.userId) {
    return res.status(400).json({ error: "You can't follow yourself." });
  }
  db.prepare("INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)").run(
    req.session.userId,
    target.id
  );
  res.json({ ok: true });
});

router.post("/:username/unfollow", requireAuth, (req, res) => {
  const target = db.prepare("SELECT * FROM users WHERE username = ?").get(req.params.username);
  if (!target) return res.status(404).json({ error: "User not found." });
  db.prepare("DELETE FROM follows WHERE follower_id = ? AND following_id = ?").run(
    req.session.userId,
    target.id
  );
  res.json({ ok: true });
});

// Simple directory for discovering people to follow
router.get("/", requireAuth, (req, res) => {
  const users = db
    .prepare(
      `SELECT u.username, u.bio, u.avatar_color,
        EXISTS(SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.following_id = u.id) as is_following
       FROM users u WHERE u.id != ? ORDER BY u.created_at DESC LIMIT 30`
    )
    .all(req.session.userId, req.session.userId);
  res.json({ users });
});

module.exports = router;
