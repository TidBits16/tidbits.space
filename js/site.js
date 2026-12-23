(function () {
  function comments(page, guestbook) {
    window.hcb_user = {
      comments_header: guestbook ? "Entries" : "Comments",
      name_label: "Name",
      content_label: guestbook ? "Message" : "Comment",
      submit: guestbook ? "Sign guestbook" : "Leave a comment",
      no_comments_msg: guestbook ? "No entries yet." : "No comments yet.",
      website_label: "Homepage (optional)",
      said: "wrote:",
      add: guestbook ? "Sign the guestbook" : "Leave a comment",
      again: guestbook ? "Sign again" : "Comment again",
      anonymous: "Anonymous",
      PAGE: page,
      RELATIVE_DATES: false
    };
    var box = document.createElement("div");
    box.id = "HCB_comment_box";
    box.innerHTML = '<a href="http://www.htmlcommentbox.com">HTML Comment Box</a> is loading comments...';
    document.getElementById("content1").appendChild(box);
    var script = document.createElement("script");
    script.src = "https://www.htmlcommentbox.com/jread?page=" + encodeURIComponent(page).replace("+", "%2B") + "&opts=1302&num=20&ts=" + Date.now();
    document.head.appendChild(script);
  }

  function applyScale() {
    var select = document.getElementById("scale");
    if (!select) return;
    document.querySelectorAll("[data-scale]").forEach(function (image) {
      var src = image.getAttribute("data-src-" + select.value);
      var link = image.closest("a");
      if (!src || image.getAttribute("src") === src) return;
      image.src = src;
      if (link) link.href = src;
    });
  }

  function bindScale() {
    var select = document.getElementById("scale");
    if (!select) return;
    select.addEventListener("change", applyScale);
    applyScale();
  }

  function startPresence() {
    var url = "https://api.lanyard.rest/v1/users/578665479292452895";
    var fallback = "not active atm :/";
    var latest = null;

    function addLine(parent, value, muted) {
      if (!value) return;
      var line = document.createElement("span");
      line.className = muted ? "discord-line discord-muted" : "discord-line";
      line.textContent = value;
      parent.appendChild(line);
    }

    function elapsed(activity) {
      if (!activity || !activity.timestamps || !activity.timestamps.start) return "";
      var seconds = Math.max(0, Math.floor((Date.now() - Number(activity.timestamps.start)) / 1000));
      var hours = Math.floor(seconds / 3600);
      var minutes = Math.floor((seconds % 3600) / 60);
      var rest = seconds % 60;
      return "(" + (hours ? hours + ":" : "") + (minutes < 10 && hours ? "0" : "") + minutes + ":" +
        (rest < 10 ? "0" : "") + rest + " elapsed)";
    }

    function progress(activity) {
      if (!activity || !activity.timestamps || !activity.timestamps.start || !activity.timestamps.end) return null;
      var start = Number(activity.timestamps.start);
      var end = Number(activity.timestamps.end);
      if (!(end > start)) return null;
      return Math.max(0, Math.min(100, ((Date.now() - start) / (end - start)) * 100));
    }

    function addProgress(parent, activity) {
      var value = progress(activity);
      if (value === null) {
        addLine(parent, elapsed(activity), true);
        var elapsedNode = parent.querySelector(".discord-line:last-child");
        if (elapsedNode) elapsedNode.classList.add("discord-elapsed");
        return;
      }
      var bar = document.createElement("span");
      bar.className = "discord-progress";
      bar.setAttribute("role", "progressbar");
      bar.setAttribute("aria-valuemin", "0");
      bar.setAttribute("aria-valuemax", "100");
      bar.appendChild(document.createElement("span"));
      parent.appendChild(bar);
      updateProgress(bar, activity);
    }

    function updateProgress(bar, activity) {
      var value = progress(activity);
      if (value === null) return;
      bar.firstChild.style.width = value + "%";
      bar.setAttribute("aria-valuenow", String(Math.round(value)));
    }

    function activities(data) {
      var custom = null;
      var main = null;
      ((data && data.activities) || []).forEach(function (activity) {
        if (!activity) return;
        if (activity.type === 4 || activity.id === "custom") custom = activity;
        else if (!main) main = activity;
      });
      return { custom: custom, main: main };
    }

    function artUrl(activity, key) {
      if (!activity || !activity.assets || !activity.assets[key]) return "";
      var image = String(activity.assets[key]);
      if (image.indexOf("spotify:") === 0) return "https://i.scdn.co/image/" + image.slice(8);
      if (image.indexOf("mp:") === 0) return "https://media.discordapp.net/" + image.slice(3);
      if (activity.application_id) return "https://cdn.discordapp.com/app-assets/" + activity.application_id + "/" + image + ".png";
      return "";
    }

    function addArt(parent, src, alt) {
      if (!src) return;
      var art = document.createElement("img");
      art.className = "discord-art";
      art.alt = alt;
      art.src = src;
      art.onerror = function () { art.remove(); };
      parent.appendChild(art);
    }

    function addNowPlaying(parent, src, alt, lines) {
      var row = document.createElement("div");
      row.className = "discord-now";
      var text = document.createElement("div");
      text.className = "discord-now-text";
      lines.forEach(function (line) {
        addLine(text, line[0], line[1]);
      });
      row.appendChild(text);
      addArt(row, src, alt);
      parent.appendChild(row);
    }

    function render(data) {
      latest = data || null;
      document.querySelectorAll(".discord-activity").forEach(function (node) {
        node.textContent = "";
        if (!data) {
          node.innerHTML = fallback;
          return;
        }
        var picked = activities(data);
        var spotify = data.listening_to_spotify ? data.spotify : null;
        if (picked.custom && (picked.custom.state || (picked.custom.emoji && picked.custom.emoji.name && !picked.custom.emoji.id))) {
          addLine(node, ((picked.custom.emoji && !picked.custom.emoji.id && picked.custom.emoji.name) ? picked.custom.emoji.name + " " : "") + (picked.custom.state || ""));
        }
        if (spotify) {
          addNowPlaying(node, spotify.album_art_url, spotify.album || spotify.song || "album art", [
            ["listening to:"],
            [spotify.song || spotify.artist],
            [spotify.song && spotify.artist ? spotify.artist : "", true]
          ]);
          addProgress(node, spotify);
        } else if (picked.main) {
          var art = artUrl(picked.main, "large_image") || artUrl(picked.main, "small_image");
          var artAlt = (picked.main.assets && picked.main.assets.large_text) || picked.main.name || "activity art";
          if (picked.main.type === 2) {
            addNowPlaying(node, art, artAlt, [
              ["listening to:"],
              [picked.main.details || picked.main.name],
              [picked.main.details && picked.main.state ? picked.main.state : "", true]
            ]);
          } else {
            var verb = ({ 0: "playing", 1: "streaming", 3: "watching", 5: "competing in" })[picked.main.type] || "using";
            var lines = [[verb + " " + (picked.main.details || picked.main.name || "")]];
            if (picked.main.name && picked.main.details && picked.main.name !== picked.main.details) lines.push([picked.main.name, true]);
            if (picked.main.state) lines.push([picked.main.state, true]);
            addNowPlaying(node, art, artAlt, lines);
          }
          addProgress(node, picked.main);
        } else if (!picked.custom) {
          addLine(node, "not active atm :/");
        }
      });
    }

    function load() {
      fetch(url).then(function (response) { return response.json(); }).then(function (payload) {
        if (payload && payload.success && payload.data) render(payload.data);
      }).catch(function () {});
    }

    load();
    setInterval(load, 20000);
    setInterval(function () {
      if (!latest) return;
      var activity = latest.listening_to_spotify && latest.spotify ? latest.spotify : activities(latest).main;
      var time = elapsed(activity);
      document.querySelectorAll(".discord-elapsed").forEach(function (node) {
        node.textContent = time;
      });
      document.querySelectorAll(".discord-progress").forEach(function (bar) {
        updateProgress(bar, activity);
      });
    }, 1000);
  }

  document.querySelectorAll(".age").forEach(function (node) {
    node.textContent = String(new Date().getFullYear() - 2004);
  });
  bindScale();

  var visitorNode = document.querySelector(".visitor-count");
  if (visitorNode) {
    var seen = sessionStorage.getItem("tidbits-visit");
    var visitUrl = "https://abacus.jasoncameron.dev/" + (seen ? "get" : "hit") + "/tidbits.space/visitors";
    fetch(visitUrl).then(function (response) { return response.json(); }).then(function (payload) {
      if (payload && payload.value != null) {
        visitorNode.textContent = String(payload.value);
        sessionStorage.setItem("tidbits-visit", "1");
      }
    }).catch(function () {});
  }

  var commentNode = document.querySelector("[data-comments]");
  if (commentNode) comments(commentNode.getAttribute("data-comments"), commentNode.hasAttribute("data-guestbook"));
  startPresence();
})();
