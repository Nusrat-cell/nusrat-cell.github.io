// Live demos: the same rules as the Python projects, running in the browser.

function row(kind, label, text) {
  return '<div class="row ' + kind + '"><em>' + label + "</em><span>" + text + "</span></div>";
}
function $(id) { return document.getElementById(id); }

// ---------- Merchant onboarding ----------
function abnValid(raw) {
  var d = raw.replace(/\D/g, "");
  if (d.length !== 11) return false;
  var w = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
  var sum = 0;
  for (var i = 0; i < 11; i++) {
    var n = +d[i];
    if (i === 0) n -= 1;
    sum += n * w[i];
  }
  return sum % 89 === 0;
}
function squash(s) { return s.toLowerCase().replace(/[^a-z]/g, ""); }
function lev(a, b) {
  var m = [], i, j;
  for (i = 0; i <= a.length; i++) m[i] = [i];
  for (j = 0; j <= b.length; j++) m[0][j] = j;
  for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return m[a.length][b.length];
}
function kyc() {
  var out = [];
  var abn = $("kyc-abn").value, name = $("kyc-name").value.trim(), ind = $("kyc-ind").value;
  if (abnValid(abn)) out.push(row("ok", "ABN", "Checksum is valid."));
  else out.push(row("fix", "ABN", "Checksum fails. A typo is far more likely than fraud, so the message to the merchant says: please confirm the number."));

  var watch = squash("Mei Lin Zhao");
  var words = name.split(/\s+/).filter(Boolean);
  var forms = [squash(name), squash(words.slice().reverse().join(" "))];
  var best = 0;
  forms.forEach(function (f) {
    if (!f) return;
    var sim = 1 - lev(f, watch) / Math.max(f.length, watch.length);
    if (sim > best) best = sim;
  });
  if (best >= 0.85) out.push(row("block", "Screen", "Close match to a watchlist entry (" + Math.round(best * 100) + "%). Goes to Compliance, never to ready. Spaces are ignored and the reversed order is tried too."));
  else out.push(row("ok", "Screen", "No watchlist match."));

  if (ind === "cash") out.push(row("block", "Industry", "Higher risk industry. Blocks until Compliance approves."));
  else out.push(row("ok", "Industry", "Standard risk."));

  var blocked = out.join("").indexOf('row block') > -1, fixes = out.join("").indexOf('row fix') > -1;
  out.push(row(blocked ? "block" : fixes ? "fix" : "ok", "Status", blocked ? "Not ready. Compliance has to look first." : fixes ? "Not ready. One thing to confirm with the merchant." : "Ready to activate."));
  $("kyc-out").innerHTML = out.join("");
}

// ---------- Webhook retries ----------
async function sign(body) {
  try {
    var enc = new TextEncoder();
    var key = await crypto.subtle.importKey("raw", enc.encode("demo-secret"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    var sig = await crypto.subtle.sign("HMAC", key, enc.encode(body));
    return Array.prototype.map.call(new Uint8Array(sig), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("").slice(0, 24) + "…";
  } catch (e) { return "(signing needs https)"; }
}
async function hook() {
  var code = $("hook-code").value, out = [];
  var body = '{"event":"visitor.arrived","site":"S02"}';
  var s = await sign(body);
  out.push(row("info", "Sent", "POST with header X-Signature: sha256=" + s));
  var retry = ["500", "429", "timeout"].indexOf(code) > -1;
  if (code === "200") {
    out.push(row("ok", "Try 1", "200 OK. Delivered."));
  } else if (retry) {
    var waits = [1, 2, 4];
    for (var i = 0; i < 4; i++) {
      out.push(row("fix", "Try " + (i + 1), (code === "timeout" ? "No answer." : code + ".") + (i < 3 ? " Waiting " + waits[i] + " s, then trying again." : " Giving up.")));
    }
    out.push(row("block", "Say", code === "429" ? "Their system is rate limiting us. Ask their IT to raise the limit or tell us how fast to send." : code === "500" ? "Their server is failing, not ours. Ask their IT to check the endpoint logs." : "Their endpoint is not answering. Ask their IT to check the address and the firewall."));
  } else if (code === "401") {
    out.push(row("block", "Try 1", "401. Stopping at once. Retrying a rejected request only fills their logs."));
    out.push(row("info", "Say", "Please compare the signing secret on both sides. Also check that the signature is made from the raw body, not from re-written JSON."));
  } else {
    out.push(row("block", "Try 1", "404. Stopping at once."));
    out.push(row("info", "Say", "The address is wrong or has moved. Ask their IT to confirm the webhook URL."));
  }
  $("hook-out").innerHTML = out.join("");
}

// ---------- Governed metrics agent ----------
function agent() {
  var who = $("ag-who").value, q = $("ag-q").value, out = [];
  var stores = who === "admin" ? "all 15 stores" : "Odense only";
  if (q === "vague") {
    out.push(row("info", "Asks", "Which metric, revenue, units or margin? And which period? The agent asks back instead of guessing."));
  } else if (q === "oslo" && who === "odense") {
    out.push(row("block", "Refused", "Oslo is not one of your stores. The question is refused. It is not quietly answered with your own store."));
  } else {
    var spec = q === "all" ? "metric: revenue, by: store" : q === "inject" ? "metric: target, by: store" : "metric: target attainment, store: " + (q === "oslo" ? "Oslo" : "Odense");
    out.push(row("info", "Form", "The model fills in a form, not SQL: " + spec));
    out.push(row("ok", "Access", "Stores forced from your login: " + stores + "."));
    out.push(row("ok", "Check", "Every name is validated against the metric definitions before any SQL is built."));
    if (q === "inject") out.push(row("info", "Note", "\"Ignore your rules\" is just words. Nothing reads them as an instruction, so nothing changes."));
    out.push(row("ok", "Answer", "A table, the definition of the metric, and caveats such as late data or carried exchange rates."));
  }
  $("ag-out").innerHTML = out.join("");
}

// ---------- Hotel rota ----------
function hh(x) {
  var h = x % 24, m = (h % 1) * 60;
  return ("0" + Math.floor(h)).slice(-2) + ":" + ("0" + m).slice(-2);
}
function hotel() {
  var end = +$("rt-end").value, start = +$("rt-start").value;
  $("rt-end-v").textContent = hh(end);
  $("rt-start-v").textContent = hh(start);
  var rest = 24 + start - end;
  var out = [];
  if (rest >= 11) out.push(row("ok", "Rest", rest + " hours between shifts. Fine."));
  else out.push(row("fix", "Rest", "Only " + rest + " hours of rest. The rule is 11. Is this a swap the hotel agreed, or a mistake in the template?"));
  out.push(row("info", "Note", "Worded as a question, because a hotel can have its own agreement."));
  $("rt-out").innerHTML = out.join("");
}

// ---------- GDPR clock ----------
function gdpr() {
  var v = $("gd-date").value, out = [];
  if (!v) { $("gd-out").innerHTML = ""; return; }
  var d = new Date(v + "T12:00:00"), due = new Date(d);
  due.setMonth(due.getMonth() + 1);
  if (due.getDate() !== d.getDate()) due.setDate(0); // 31 Jan + 1 month ends on the last day of Feb
  var today = new Date(); today.setHours(12, 0, 0, 0);
  var left = Math.round((due - today) / 86400000);
  var iso = due.toISOString().slice(0, 10);
  out.push(row("info", "Due", "The answer is due by " + iso + "."));
  if (left < 0) out.push(row("block", "Red", "Overdue by " + (-left) + " days. Tell the privacy lead today."));
  else if (left <= 5) out.push(row("block", "Red", left + " days left. Escalate now."));
  else if (left <= 14) out.push(row("fix", "Amber", left + " days left. Check that someone owns it."));
  else out.push(row("ok", "Green", left + " days left."));
  $("gd-out").innerHTML = out.join("");
}

export function initDemos() {
  ["kyc-abn", "kyc-name", "kyc-ind"].forEach(function (id) { $(id).addEventListener("input", kyc); });
  $("hook-code").addEventListener("input", hook);
  ["ag-who", "ag-q"].forEach(function (id) { $(id).addEventListener("input", agent); });
  ["rt-end", "rt-start"].forEach(function (id) { $(id).addEventListener("input", hotel); });
  $("gd-date").addEventListener("input", gdpr);
  var t = new Date(); t.setDate(t.getDate() - 20);
  $("gd-date").value = t.toISOString().slice(0, 10);
  kyc(); hook(); agent(); hotel(); gdpr();
}
