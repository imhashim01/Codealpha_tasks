# Corkboard — Mini Social Media Platform (Task 2)

A small social media app: user accounts, posts, comments, likes, and a
follow system. Backend is Express.js with a SQLite database (via
better-sqlite3); frontend is plain HTML/CSS/JavaScript (no framework).

## Features

- **Accounts**: register / log in / log out (sessions + hashed passwords)
- **User profiles**: bio, avatar, post count, follower/following counts
- **Posts**: create, delete, 500-character limit
- **Comments**: add comments to any post
- **Likes**: like/unlike a post
- **Follow system**: follow/unfollow other users, feed shows posts from
  people you follow (plus your own)
- **Discover page**: browse and follow other users

## Project structure

```
social-app/
├── server.js              # Express app entry point
├── db/database.js         # SQLite connection + schema (auto-created)
├── middleware/auth.js     # requireAuth guard for protected routes
├── routes/
│   ├── auth.js             # register, login, logout, /me
│   ├── users.js            # profiles, bio update, follow/unfollow, discover
│   └── posts.js            # posts, likes, comments
└── public/
    ├── index.html
    ├── css/style.css
    └── js/app.js           # single-page app (hash routing, fetch calls)
```

## Database schema

- `users(id, username, email, password_hash, bio, avatar_color, created_at)`
- `posts(id, user_id, content, created_at)`
- `comments(id, post_id, user_id, content, created_at)`
- `likes(id, post_id, user_id, created_at)` — unique per (post, user)
- `follows(id, follower_id, following_id, created_at)` — unique per pair

The database file (`social.db`) is created automatically the first time
you run the server — no manual setup needed.

## How to run

```bash
cd social-app
npm install
npm start
```

Then open **http://localhost:3000** in your browser.

To try the follow/feed features, open a second browser (or an incognito
window) and register a second account — the feed only shows posts from
accounts you follow, plus your own.

## API overview

| Method | Route                          | Description                    |
|--------|---------------------------------|---------------------------------|
| POST   | /api/auth/register              | Create an account              |
| POST   | /api/auth/login                 | Log in                         |
| POST   | /api/auth/logout                | Log out                        |
| GET    | /api/auth/me                    | Current session user           |
| GET    | /api/users                      | Discover other users           |
| GET    | /api/users/:username            | Profile + stats + their posts  |
| PUT    | /api/users/me                   | Update your bio                |
| POST   | /api/users/:username/follow     | Follow a user                  |
| POST   | /api/users/:username/unfollow   | Unfollow a user                |
| GET    | /api/posts/feed                 | Your feed (you + who you follow)|
| POST   | /api/posts                      | Create a post                  |
| DELETE | /api/posts/:id                  | Delete your own post           |
| POST   | /api/posts/:id/like             | Like a post                    |
| POST   | /api/posts/:id/unlike           | Unlike a post                  |
| GET    | /api/posts/:id/comments         | List comments on a post        |
| POST   | /api/posts/:id/comments         | Add a comment                  |
| DELETE | /api/posts/comments/:id         | Delete your own comment        |

## Notes for extending it

- Swap `better-sqlite3` for `pg` or `mysql2` if you need a networked DB.
- Session secret in `server.js` is a placeholder — move it to an
  environment variable before deploying anywhere public.
- Passwords are hashed with bcrypt; nothing is ever stored in plain text.
