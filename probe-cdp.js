// پروب CDP: بررسی مماس بودن لبه پایینی آخرین ردیف با لبه پایینی جدول
// در پنل‌های دسته‌بندی، تگ، برند، ویژگی
const http = require("http");

function getJson(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: "127.0.0.1", port: 9222, path }, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on("error", reject);
  });
}

const WebSocket = (() => {
  // بدون ws module؛ از net خام استفاده می‌کنیم
  const net = require("net");
  const crypto = require("crypto");

  function connect(url) {
    return new Promise((resolve, reject) => {
      const u = new URL(url);
      const key = crypto.randomBytes(16).toString("base64");
      const socket = net.connect(u.port, u.hostname, () => {
        socket.write(
          `GET ${u.pathname}${u.search} HTTP/1.1\r\n` +
          `Host: ${u.host}\r\n` +
          `Upgrade: websocket\r\n` +
          `Connection: Upgrade\r\n` +
          `Sec-WebSocket-Key: ${key}\r\n` +
          `Sec-WebSocket-Version: 13\r\n\r\n`
        );
      });
      let buf = Buffer.alloc(0);
      let handshook = false;
      const handlers = new Map();
      let nextId = 1;
      const pending = [];

      socket.on("data", (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        if (!handshook) {
          const idx = buf.indexOf("\r\n\r\n");
          if (idx < 0) return;
          handshook = true;
          buf = buf.slice(idx + 4);
        }
        // parse websocket frames
        while (true) {
          if (buf.length < 2) return;
          const fin = buf[0] & 0x80;
          const opcode = buf[0] & 0x0f;
          let payloadLen = buf[1] & 0x7f;
          let offset = 2;
          if (payloadLen === 126) {
            if (buf.length < 4) return;
            payloadLen = buf.readUInt16BE(2);
            offset = 4;
          } else if (payloadLen === 127) {
            if (buf.length < 10) return;
            payloadLen = Number(buf.readBigUInt64BE(2));
            offset = 10;
          }
          if (buf.length < offset + payloadLen) return;
          const payload = buf.slice(offset, offset + payloadLen);
          buf = buf.slice(offset + payloadLen);
          if (opcode === 1) {
            const msg = JSON.parse(payload.toString());
            if (msg.id && handlers.has(msg.id)) {
              handlers.get(msg.id)(msg);
              handlers.delete(msg.id);
            }
          }
        }
      });

      socket.on("error", reject);

      function send(method, params) {
        return new Promise((res2, rej) => {
          const id = nextId++;
          handlers.set(id, (msg) => {
            if (msg.error) rej(new Error(JSON.stringify(msg.error)));
            else res2(msg.result);
          });
          const str = JSON.stringify({ id, method, params: params || {} });
          const data = Buffer.from(str);
          const mask = crypto.randomBytes(4);
          const masked = Buffer.alloc(data.length);
          for (let i = 0; i < data.length; i++) {
            masked[i] = data[i] ^ mask[i % 4];
          }
          let header;
          if (data.length < 126) {
            header = Buffer.from([0x81, 0x80 | data.length]);
          } else if (data.length < 65536) {
            header = Buffer.alloc(4);
            header[0] = 0x81;
            header[1] = 0xfe;
            header.writeUInt16BE(data.length, 2);
          } else {
            header = Buffer.alloc(10);
            header[0] = 0x81;
            header[1] = 0xff;
            header.writeBigUInt64BE(BigInt(data.length), 2);
          }
          socket.write(Buffer.concat([header, mask, masked]));
        });
      }

      resolve({ send, close: () => socket.end() });
    });
  }
  return { connect };
})();

const PROBE = `
(() => {
  const scroller = document.querySelector(".admin-list-scroller-hidden");
  if (!scroller) return { error: "scroller not found" };
  const scrollerRect = scroller.getBoundingClientRect();
  const table = scroller.querySelector("table");
  if (!table) return { error: "table not found" };
  const tbody = table.querySelector("tbody");
  if (!tbody) return { error: "tbody not found" };

  const rows = Array.from(tbody.querySelectorAll("tr"));
  // پیدا کردن آخرین ردیف کاملاً قابل مشاهده
  let lastRow = null, lastBottom = 0;
  for (const r of rows) {
    const rr = r.getBoundingClientRect();
    if (rr.bottom <= scrollerRect.bottom + 0.5 && rr.height > 0) {
      lastRow = r; lastBottom = rr.bottom;
    }
  }
  if (!lastRow && rows.length) {
    lastRow = rows[0];
    lastBottom = lastRow.getBoundingClientRect().bottom;
  }
  if (!lastRow) return { error: "no rows" };

  const gap = scrollerRect.bottom - lastBottom;
  // مقادیر تشخیصی
  const firstRow = rows.find(r => r.getBoundingClientRect().height > 0);
  const r1 = firstRow ? firstRow.getBoundingClientRect() : null;
  const second = rows.find(r => r.getBoundingClientRect().height > 0 && r !== firstRow);
  const r2 = second ? second.getBoundingClientRect() : null;
  const thead = table.querySelector("thead");
  const th = thead ? thead.getBoundingClientRect() : null;

  return {
    url: location.href,
    rowCount: rows.length,
    scrollerBottom: Math.round(scrollerRect.bottom * 10) / 10,
    scrollerHeight: Math.round(scrollerRect.height * 10) / 10,
    theadHeight: th ? Math.round(th.height * 10) / 10 : 0,
    theadBottom: th ? Math.round(th.bottom * 10) / 10 : 0,
    firstRowHeight: r1 ? Math.round(r1.height * 10) / 10 : 0,
    rowDelta: (r1 && r2) ? Math.round((r2.top - r1.top) * 10) / 10 : 0,
    lastRowBottom: Math.round(lastBottom * 10) / 10,
    gap: Math.round(gap * 10) / 10,
    absGap: Math.abs(Math.round(gap * 10) / 10),
    tangent: Math.abs(gap) < 2,
    snapped: scroller.classList.contains("admin-list-rows-snapped"),
    rowHeightVar: scroller.style.getPropertyValue("--admin-list-row-height"),
    headerHeightVar: scroller.style.getPropertyValue("--admin-list-header-height"),
  };
})()
`;

async function main() {
  const targets = [
    ["categories", "categories"],
    ["tags", "tags"],
    ["brands", "brands"],
    ["attributes", "attributes"],
  ];

  const targets_ = await getJson("/json/list");
  let page = targets_.find((t) => t.type === "page");
  if (!page) throw new Error("no page target");
  const ws = await WebSocket.connect(page.webSocketDebuggerUrl);
  await ws.send("Runtime.enable");
  await ws.send("Page.enable");

  const results = [];
  for (const [name, tab] of targets) {
    const url = `http://localhost:3003/admin?tab=${tab}`;
    await ws.send("Page.navigate", { url });
    await new Promise((r) => setTimeout(r, 4000));
    let attempts = 0;
    let out;
    while (attempts < 5) {
      try {
        const res = await ws.send("Runtime.evaluate", { expression: PROBE, returnByValue: true });
        out = res.result ? res.result.value : { error: "no result" };
        if (out && !out.error) break;
      } catch (e) { out = { error: e.message }; }
      attempts++;
      await new Promise((r) => setTimeout(r, 1500));
    }
    console.log(`${name}:`, JSON.stringify(out));
    results.push({ name, ...out });
  }

  ws.close();
  console.log("\n=== SUMMARY ===");
  for (const r of results) {
    if (r.error) { console.log(`${r.name}: ERROR ${r.error}`); continue; }
    console.log(`${r.name}: gap=${r.gap} tangent=${r.tangent} snapped=${r.snapped}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
