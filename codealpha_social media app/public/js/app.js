(() => {
  const state = {
    user: null,
    viewingProfile: null,
    activePostId: null,
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // ---------- helpers ----------
  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function initials(name) {
    return name.slice(0, 2).toUpperCase();
  }

  function timeAgo(iso) {
    const d = new Date(iso + "Z");
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return Math.floor(diff / 60) + "m ago";
    if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
    if (diff < 86400 * 7) return Math.floor(diff / 86400) + "d ago";
    return d.toLocaleDateString();
  }

  function toast(msg, isError = false) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.toggle("error", isError);
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  async function api(path, options = {}) {
    const res = await fetch("/api" + path, {
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  }

  // ---------- avatar ----------
  function avatarEl(username, color, size = "") {
    const div = document.createElement("div");
    div.className = "avatar" + (size ? " " + size : "");
    div.style.background = color || "#4F6B54";
    div.textContent = initials(username || "?");
    return div;
  }

  // ---------- auth screen ----------
  function showAuthScreen() {
    $("#auth-screen").classList.remove("hidden");
    $("#app").classList.add("hidden");
  }

  function showApp() {
    $("#auth-screen").classList.add("hidden");
    $("#app").classList.remove("hidden");
    $("#composer-avatar").innerHTML = "";
    $("#composer-avatar").appendChild(avatarEl(state.user.username, state.user.avatarColor));
  }

  $$(".auth-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      $$(".auth-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const isLogin = tab.dataset.tab === "login";
      $("#login-form").classList.toggle("hidden", !isLogin);
      $("#register-form").classList.toggle("hidden", isLogin);
    });
  });

  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#login-error").textContent = "";
    try {
      const { user } = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          username: $("#login-username").value.trim(),
          password: $("#login-password").value,
        }),
      });
      state.user = user;
      showApp();
      navigate("feed");
    } catch (err) {
      $("#login-error").textContent = err.message;
    }
  });

  $("#register-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#register-error").textContent = "";
    try {
      const { user } = await api("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: $("#register-username").value.trim(),
          email: $("#register-email").value.trim(),
          password: $("#register-password").value,
        }),
      });
      state.user = user;
      showApp();
      navigate("feed");
      toast("Welcome to Corkboard, " + user.username + "!");
    } catch (err) {
      $("#register-error").textContent = err.message;
    }
  });

  $("#logout-btn").addEventListener("click", async () => {
    await api("/auth/logout", { method: "POST" });
    state.user = null;
    location.hash = "";
    showAuthScreen();
  });

  // ---------- routing ----------
  function navigate(route) {
    if (!route) route = "feed";
    location.hash = route.startsWith("profile/") ? route : route;
    render(route);
  }

  window.addEventListener("hashchange", () => {
    render(location.hash.slice(1) || "feed");
  });

  function render(route) {
    if (!state.user) return;
    $$(".view").forEach((v) => v.classList.add("hidden"));
    $$(".topnav a").forEach((a) => a.classList.remove("active"));

    if (route.startsWith("profile")) {
      const parts = route.split("/");
      const username = parts[1] || state.user.username;
      $("#view-profile").classList.remove("hidden");
      $("#nav-profile").classList.add("active");
      loadProfile(username);
    } else if (route === "discover") {
      $("#view-discover").classList.remove("hidden");
      $('[data-route="discover"]').classList.add("active");
      loadDiscover();
    } else {
      $("#view-feed").classList.remove("hidden");
      $('[data-route="feed"]').classList.add("active");
      loadFeed();
    }
  }

  // ---------- post card rendering ----------
  function renderPostCard(post) {
    const card = document.createElement("article");
    card.className = "pin-card";
    card.dataset.postId = post.id;

    const head = document.createElement("div");
    head.className = "pin-card-head";
    head.appendChild(avatarEl(post.username, post.avatar_color));
    const meta = document.createElement("div");
    meta.innerHTML = `
      <div class="pin-card-author"><a href="#profile/${encodeURIComponent(post.username)}">${escapeHtml(post.username)}</a></div>
      <div class="pin-card-time">${timeAgo(post.created_at)}</div>
    `;
    head.appendChild(meta);
    card.appendChild(head);

    const content = document.createElement("p");
    content.className = "pin-card-content";
    content.textContent = post.content;
    card.appendChild(content);

    const actions = document.createElement("div");
    actions.className = "pin-card-actions";

    const likeBtn = document.createElement("button");
    likeBtn.className = "action-btn" + (post.liked_by_me ? " liked" : "");
    likeBtn.innerHTML = `<span class="icon">${post.liked_by_me ? "&#9825;" : "&#9825;"}</span><span class="like-count">${post.like_count}</span>`;
    likeBtn.addEventListener("click", async () => {
      try {
        const endpoint = likeBtn.classList.contains("liked") ? "unlike" : "like";
        const { likeCount, liked } = await api(`/posts/${post.id}/${endpoint}`, { method: "POST" });
        likeBtn.classList.toggle("liked", liked);
        likeBtn.querySelector(".like-count").textContent = likeCount;
      } catch (err) {
        toast(err.message, true);
      }
    });
    actions.appendChild(likeBtn);

    const commentBtn = document.createElement("button");
    commentBtn.className = "action-btn";
    commentBtn.innerHTML = `<span class="icon">&#128172;</span><span>${post.comment_count} comment${post.comment_count === 1 ? "" : "s"}</span>`;
    commentBtn.addEventListener("click", () => openComments(post));
    actions.appendChild(commentBtn);

    const spacer = document.createElement("span");
    spacer.className = "spacer";
    actions.appendChild(spacer);

    if (post.user_id === state.user.id) {
      const delBtn = document.createElement("button");
      delBtn.className = "btn-danger-link";
      delBtn.textContent = "Unpin";
      delBtn.addEventListener("click", async () => {
        if (!confirm("Remove this post from the board?")) return;
        try {
          await api(`/posts/${post.id}`, { method: "DELETE" });
          card.remove();
          toast("Post removed.");
        } catch (err) {
          toast(err.message, true);
        }
      });
      actions.appendChild(delBtn);
    }

    card.appendChild(actions);
    return card;
  }

  // ---------- feed ----------
  async function loadFeed() {
    const list = $("#feed-list");
    list.innerHTML = "";
    try {
      const { posts } = await api("/posts/feed");
      $("#feed-empty").classList.toggle("hidden", posts.length > 0);
      posts.forEach((p) => list.appendChild(renderPostCard(p)));
    } catch (err) {
      toast(err.message, true);
    }
  }

  $("#composer-input").addEventListener("input", (e) => {
    $("#composer-count").textContent = 500 - e.target.value.length;
  });

  $("#composer").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = $("#composer-input");
    const content = input.value.trim();
    if (!content) return;
    try {
      const { post } = await api("/posts", { method: "POST", body: JSON.stringify({ content }) });
      input.value = "";
      $("#composer-count").textContent = "500";
      $("#feed-empty").classList.add("hidden");
      $("#feed-list").prepend(renderPostCard(post));
    } catch (err) {
      toast(err.message, true);
    }
  });

  // ---------- discover ----------
  async function loadDiscover() {
    const list = $("#discover-list");
    list.innerHTML = "";
    try {
      const { users } = await api("/users");
      if (users.length === 0) {
        list.innerHTML = '<p class="empty-state">No other boards yet — invite a classmate!</p>';
        return;
      }
      users.forEach((u) => {
        const row = document.createElement("div");
        row.className = "person-row";
        row.appendChild(avatarEl(u.username, u.avatar_color));
        const info = document.createElement("div");
        info.className = "person-info";
        info.innerHTML = `<div class="person-name"><a href="#profile/${encodeURIComponent(u.username)}">${escapeHtml(u.username)}</a></div>
          <div class="person-bio">${escapeHtml(u.bio || "No bio yet.")}</div>`;
        row.appendChild(info);

        const btn = document.createElement("button");
        btn.className = "btn " + (u.is_following ? "btn-ghost" : "btn-primary") + " btn-sm";
        btn.textContent = u.is_following ? "Following" : "Follow";
        btn.addEventListener("click", async () => {
          const action = btn.textContent === "Follow" ? "follow" : "unfollow";
          try {
            await api(`/users/${encodeURIComponent(u.username)}/${action}`, { method: "POST" });
            btn.textContent = action === "follow" ? "Following" : "Follow";
            btn.className = "btn " + (action === "follow" ? "btn-ghost" : "btn-primary") + " btn-sm";
          } catch (err) {
            toast(err.message, true);
          }
        });
        row.appendChild(btn);
        list.appendChild(row);
      });
    } catch (err) {
      toast(err.message, true);
    }
  }

  // ---------- profile ----------
  async function loadProfile(username) {
    try {
      const data = await api(`/users/${encodeURIComponent(username)}`);
      state.viewingProfile = data;

      $("#profile-avatar").innerHTML = "";
      $("#profile-avatar").appendChild(avatarEl(data.user.username, data.user.avatarColor, "avatar-lg"));
      $("#profile-username").textContent = data.user.username;
      $("#profile-bio").textContent = data.user.bio || "No bio yet.";
      $("#stat-posts").textContent = data.stats.posts;
      $("#stat-followers").textContent = data.stats.followers;
      $("#stat-following").textContent = data.stats.following;

      const followBtn = $("#profile-follow-btn");
      const editBtn = $("#profile-edit-btn");
      $("#bio-form").classList.add("hidden");

      if (data.isMe) {
        followBtn.classList.add("hidden");
        editBtn.classList.remove("hidden");
      } else {
        editBtn.classList.add("hidden");
        followBtn.classList.remove("hidden");
        followBtn.textContent = data.isFollowing ? "Following" : "Follow";
        followBtn.className = "btn btn-sm " + (data.isFollowing ? "btn-ghost" : "btn-primary");
      }

      const list = $("#profile-list");
      list.innerHTML = "";
      if (data.posts.length === 0) {
        list.innerHTML = '<p class="empty-state">No pins on this board yet.</p>';
      } else {
        data.posts.forEach((p) => list.appendChild(renderPostCard(p)));
      }
    } catch (err) {
      toast(err.message, true);
    }
  }

  $("#profile-follow-btn").addEventListener("click", async () => {
    const btn = $("#profile-follow-btn");
    const username = state.viewingProfile.user.username;
    const action = btn.textContent === "Follow" ? "follow" : "unfollow";
    try {
      await api(`/users/${encodeURIComponent(username)}/${action}`, { method: "POST" });
      loadProfile(username);
    } catch (err) {
      toast(err.message, true);
    }
  });

  $("#profile-edit-btn").addEventListener("click", () => {
    $("#bio-input").value = state.viewingProfile.user.bio || "";
    $("#bio-form").classList.remove("hidden");
  });
  $("#bio-cancel").addEventListener("click", () => $("#bio-form").classList.add("hidden"));
  $("#bio-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api("/users/me", { method: "PUT", body: JSON.stringify({ bio: $("#bio-input").value }) });
      $("#bio-form").classList.add("hidden");
      loadProfile(state.user.username);
      toast("Bio updated.");
    } catch (err) {
      toast(err.message, true);
    }
  });

  // ---------- comments modal ----------
  function openComments(post) {
    state.activePostId = post.id;
    $("#modal-post").innerHTML = "";
    $("#modal-post").appendChild(renderPostCard(post));
    $("#modal-post").querySelector(".pin-card-actions").remove();
    $("#comments-modal").classList.remove("hidden");
    loadComments(post.id);
  }

  function closeComments() {
    $("#comments-modal").classList.add("hidden");
    state.activePostId = null;
  }
  $("#modal-close").addEventListener("click", closeComments);
  $("#modal-backdrop").addEventListener("click", closeComments);

  async function loadComments(postId) {
    const list = $("#modal-comments");
    list.innerHTML = "Loading...";
    try {
      const { comments } = await api(`/posts/${postId}/comments`);
      list.innerHTML = "";
      if (comments.length === 0) {
        list.innerHTML = '<p class="no-comments">No comments yet — be the first to say something.</p>';
        return;
      }
      comments.forEach((c) => {
        const row = document.createElement("div");
        row.className = "comment-row";
        row.appendChild(avatarEl(c.username, c.avatar_color));
        const body = document.createElement("div");
        body.className = "comment-body";
        body.innerHTML = `<div class="comment-author">${escapeHtml(c.username)} <span class="comment-time">${timeAgo(c.created_at)}</span></div>
          <p class="comment-text">${escapeHtml(c.content)}</p>`;
        row.appendChild(body);
        list.appendChild(row);
      });
    } catch (err) {
      toast(err.message, true);
    }
  }

  $("#comment-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = $("#comment-input");
    const content = input.value.trim();
    if (!content || !state.activePostId) return;
    try {
      await api(`/posts/${state.activePostId}/comments`, { method: "POST", body: JSON.stringify({ content }) });
      input.value = "";
      loadComments(state.activePostId);
      // keep feed comment counts fresh next time it renders
    } catch (err) {
      toast(err.message, true);
    }
  });

  // ---------- boot ----------
  (async function init() {
    try {
      const { user } = await api("/auth/me");
      if (user) {
        state.user = user;
        showApp();
        navigate(location.hash.slice(1) || "feed");
      } else {
        showAuthScreen();
      }
    } catch (err) {
      showAuthScreen();
    }
  })();
})();
