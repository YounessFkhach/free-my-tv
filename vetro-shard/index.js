var http = require("http");
var PORT = 8098;
var FMTV_ID = "FreeMyTVio.FreeMyTV";
var APP_ID_RE = /^[A-Za-z0-9._-]{2,120}$/;
var PROTECTED = {
  "org.tizen.tv-viewer": true, "org.tizen.menu": true, "org.tizen.function-osd": true,
  "com.samsung.tv.sboard-app": true, "org.tizen.welcome-mode": true, "org.tizen.hbbtv": true,
  "org.tizen.ScreenMirroring-app-tv": true, "com.samsung.hitcomp": true, "org.tizen.volume": true,
  "org.tizen.volume-app": true, "org.tizen.screen-saver": true, "com.samsung.tv.notification": true,
  "com.samsung.tv.coba.adagent": true, "org.tizen.ambientapp": true, "com.samsung.tv.quicklaunch": true
};
var SMACK_CMD = "printf 'User::Pkg::FreeMyTVio User::Pkg::vetrotvapp rw\\nUser::Pkg::vetrotvapp User::Pkg::FreeMyTVio rw\\n' > /sys/fs/smackfs/load2";
var LAUNCH_CMD = "p=$(cat /home/owner/vetro-tuner.pid 2>/dev/null); if [ -n \"$p\" ] && [ -d /proc/$p ] && [ -p /tmp/vetro-tuner.ctl ] && [ -e /tmp/vetro-tuner.ctl.shown ]; then ( exec 3<>/tmp/vetro-tuner.ctl && echo 'hide' >&3 ); fi; /usr/bin/app_launcher -e " + FMTV_ID;
module.exports = function (ctx) {
  var server = null;
  var smackApplied = false;
  function applySmack() {
    ctx.execute(SMACK_CMD, 5000).then(function () { smackApplied = true; }, function () {});
  }
  function send(req, res, code, obj) {
    var body = JSON.stringify(obj);
    var origin = (req.headers && req.headers.origin) || "*";
    res.writeHead(code, {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Private-Network": "true",
      "Vary": "Origin"
    });
    res.end(body);
  }
  return {
    start: function () {
      if (server) return;
      applySmack();
      server = http.createServer(function (req, res) {
        if (req.method === "OPTIONS") { send(req, res, 200, { ok: true }); return; }
        if (req.method === "GET" && req.url === "/health") { send(req, res, 200, { ok: true, smack: smackApplied }); return; }
        if (req.method === "POST" && req.url === "/close") {
          var raw = "";
          req.on("data", function (c) { if (raw.length < 4096) raw += c; });
          req.on("end", function () {
            var id = "";
            try {
              var p = JSON.parse(raw);
              if (p && typeof p.appId === "string") id = p.appId.trim();
            } catch (e) {
              id = raw.trim();
            }
            if (!APP_ID_RE.test(id) || PROTECTED[id] || id.indexOf("vetrotvapp") === 0) {
              send(req, res, 400, { ok: false, error: "Protected or invalid appId" });
              return;
            }
            var cmd = "( /usr/bin/app_launcher -t " + id + "; sleep 1; /usr/bin/app_launcher -r " + id + " | grep -q 'result: running' && /usr/bin/app_launcher -k " + id + " ) >/dev/null 2>&1 &";
            ctx.execute(cmd, 8000).then(function () {
              send(req, res, 200, { ok: true, appId: id });
            }, function (err) {
              send(req, res, 500, { ok: false, error: (err && err.message) || "exec failed" });
            });
          });
          return;
        }
        send(req, res, 404, { ok: false, error: "not found" });
      });
      server.on("error", function () {});
      server.listen(PORT, "127.0.0.1");
    },
    stop: function () {
      if (server) { try { server.close(); } catch (e) {} server = null; }
    },
    launch: function (appId) {
      if (appId !== FMTV_ID) return false;
      return ctx.execute(LAUNCH_CMD, 5000).then(function () { return true; });
    },
    status: function () { return { port: PORT, listening: !!server, smackApplied: smackApplied }; }
  };
};
