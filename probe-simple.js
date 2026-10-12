const http = require("http");
function getJson(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: "127.0.0.1", port: 9222, path }, (res) => {
      let d = ""; res.on("data", (c) => (d += c));
      res.on("end", () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    }).on("error", reject);
  });
}
const net = require("net");
const crypto = require("crypto");
function connect(url) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const key = crypto.randomBytes(16).toString("base64");
    const socket = net.connect(u.port, u.hostname, () => {
      socket.write(
        `GET ${u.pathname}${u.search} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`
      );
    });
    let buf = Buffer.alloc(0); let handshook = false;
    const handlers = new Map(); let nextId = 1;
    socket.on("data", (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (!handshook) {
        const idx = buf.indexOf("\r\n\r\n");
        if (idx < 0) return;
        handshook = true; buf = buf.slice(idx + 4);
      }
      while (true) {
        if (buf.length < 2) return;
        const opcode = buf[0] & 0x0f;
        let payloadLen = buf[1] & 0x7f; let offset = 2;
        if (payloadLen === 126) { if (buf.length < 4) return; payloadLen = buf.readUInt16BE(2); offset = 4; }
        else if (payloadLen === 127) { if (buf.length < 10) return; payloadLen = Number(buf.readBigUInt64BE(2)); offset = 10; }
        if (buf.length < offset + payloadLen) return;
        const payload = buf.slice(offset, offset + payloadLen);
        buf = buf.slice(offset + payloadLen);
        if (opcode === 1) {
          const msg = JSON.parse(payload.toString());
          if (msg.id && handlers.has(msg.id)) { handlers.get(msg.id)(msg); handlers.delete(msg.id); }
        }
      }
    });
    socket.on("error", reject);
    function send(method, params) {
      return new Promise((res2, rej) => {
        const id = nextId++;
        handlers.set(id, (msg) => { if (msg.error) rej(new Error(JSON.stringify(msg.error))); else res2(msg.result); });
        const str = JSON.stringify({ id, method, params: params || {} });
        const data = Buffer.from(str);
        const mask = crypto.randomBytes(4);
        const masked = Buffer.alloc(data.length);
        for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4];
        let header;
        if (data.length < 126) { header = Buffer.from([0x81, 0x80 | data.length]); }
        else if (data.length < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 0xfe; header.writeUInt16BE(data.length, 2); }
        else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 0xff; header.writeBigUInt64BE(BigInt(data.length), 2); }
        socket.write(Buffer.concat([header, mask, masked]));
      });
    }
    resolve({ send, close: () => socket.end() });
  });
}
(async () => {
  const list = await getJson("/json/list");
  const page = list.find((t) => t.type === "page");
  const ws = await connect(page.webSocketDebuggerUrl);
  await ws.send("Page.enable");
  await ws.send("Runtime.enable");
  const nav = await ws.send("Page.navigate", { url: "http://localhost:3003/admin?tab=tags" });
  console.log("nav:", JSON.stringify(nav).slice(0, 200));
  await new Promise((r) => setTimeout(r, 5000));
  const res = await ws.send("Runtime.evaluate", {
    expression: "JSON.stringify({url: location.href, title: document.title, hasScroller: !!document.querySelector('.admin-list-scroller-hidden'), bodyText: document.body.innerText.slice(0, 300)})",
    returnByValue: true
  });
  console.log("result:", JSON.stringify(res.result ? res.result.value : res).slice(0, 600));
  ws.close();
})();
