"use strict";
/* ---------- Umweg über einen Server ----------
   Nur wenn der Schalter „Über Server verbinden“ auf beiden Geräten an ist, von sich aus ist er aus. viaServer: sein Stand auf diesem Gerät.
   Finden zwei Geräte keinen direkten Weg, reicht dann ein öffentlicher MQTT-Server ihre Nachrichten weiter. Ein direkter Weg fehlt zum Beispiel, wenn Android dem Browser das eigene Netz sperrt (seit Android 17
   die Erlaubnis „Geräte in der Nähe“) oder das WLAN die Geräte voneinander trennt.
   Nachrichten gehen ohne Aufheben durch (QoS 0, kein „retain“, keine Sitzung). Jede Seite würfelt ein Schlüsselpaar und schickt über den Vermittler nur die öffentliche Hälfte (ECDH). Raum und Schlüssel sind für jede Leitung neu, der MQTT-Server sieht nur Verschlüsseltes.
   Beide Server laufen gleichzeitig. Geantwortet wird auf dem, der schneller war. Schweigt der, gehen die Nachrichten wieder über beide. Doppelte erkennt der Empfänger an ihrer Nummer. */
const RELAYS = ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt"];
const VIA = `${GAME.id}-server`; let viaServer = false; try { viaServer = localStorage.getItem(VIA) === "an"; } catch (e) {}
const detour = (() => {
  const write = new TextEncoder(), read = new TextDecoder(), rooms = new Map(); let posts = [], watch;
  const words = s => { const b = write.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const packet = (type, body) => { const size = []; let n = body.length; do size.push(n & 127 | (n > 127 ? 128 : 0)); while (n >>= 7); return new Uint8Array([type, ...size, ...body]); };
  const listen = room => packet(0x82, [0, 1, ...words(room), 0]);
  /* Eine Verbindung zu einem der Server, für alle Leitungen dieses Geräts gemeinsam. heard: wann sie zuletzt etwas gehört hat */
  function post(url) {
    let ws, heard; const self = {on: false, send(p) { if (self.on && ws.readyState === 1) ws.send(p); }, close() { self.on = false; ws.onopen = ws.onmessage = ws.onclose = null; ws.close(); }, connect, check() { const quiet = Date.now() - heard; if (quiet > (ws.readyState > 1 ? 2500 : 10000)) connect(); else if (quiet > 5000) self.send(packet(0xc0, [])); }};
    function take(type, body) {
      if (type === 2 && body[1] === 0) { self.on = true; for (const room of rooms.keys()) self.send(listen(room)); }
      else if (type === 9) for (const r of rooms.values()) r.hail();
      else if (type === 3) { const n = 2 + (body[0] << 8 | body[1]); rooms.get(read.decode(body.subarray(2, n)))?.got(body.slice(n), self); }
    }
    function connect() {
      if (ws) self.close(); heard = Date.now(); let rest = []; ws = new WebSocket(url, "mqtt"); ws.binaryType = "arraybuffer";
      ws.onopen = () => ws.send(packet(0x10, [...words("MQTT"), 4, 2, 0, 60, ...words(randomId().slice(0, 20))])); ws.onclose = () => { self.on = false; };
      ws.onmessage = ({data}) => { // Pakete können zusammen oder in Stücken ankommen
        heard = Date.now(); const all = new Uint8Array([...rest, ...new Uint8Array(data)]); let at = 0;
        for (;;) { let i = at + 1, size = 0, shift = 0, b; do { b = all[i++]; size |= (b & 127) << shift; shift += 7; } while (b > 127 && shift < 28); if (b === undefined || i + size > all.length) break; take(all[at] >> 4, all.subarray(i, i + size)); at = i + size; }
        rest = all.slice(at); if (rest.length > 1e5) connect();
      };
    }
    connect(); return self;
  }
  const CURVE = {name: "ECDH", namedCurve: "P-256"}, CIPHER = {name: "AES-GCM", length: 256};
  /* own: das eigene Schlüsselpaar aus pair(), das den Browser nicht verlässt. key: die öffentliche Hälfte der anderen Seite */
  const agree = async (own, key) => crypto.subtle.deriveKey({name: "ECDH", public: await crypto.subtle.importKey("raw", Uint8Array.from(atob(key), c => c.charCodeAt()), CURVE, false, [])}, own.privateKey, CIPHER, false, ["encrypt", "decrypt"]);
  /* Eine Leitung, zu bedienen wie ein RTCDataChannel. side: 0 beim Host, 1 beim Gast */
  function open(room, own, key, side) {
    const mine = `${room}/${side}`, theirs = `${room}/${1 - side}`, secret = agree(own, key);
    let n = 0, last = 0, at = 0, via, out = secret, into = secret; // out und into: Reihen, damit beim Ver- und Entschlüsseln nichts überholt
    const line = {
      readyState: "connecting", relay: true,
      send(text) {
        out = out.then(async () => {
          const iv = crypto.getRandomValues(new Uint8Array(12)), box = await crypto.subtle.encrypt({name: "AES-GCM", iv}, await secret, write.encode(`${side}${++n}|${text}`)), p = packet(0x30, [...words(theirs), ...iv, ...new Uint8Array(box)]);
          for (const x of Date.now() - at < 2500 && via.on ? [via] : posts) x.send(p);
        }).catch(() => {});
      },
      close() {
        line.readyState = "closed"; clearInterval(knock); rooms.delete(mine); if (rooms.size) return posts.forEach(x => x.send(packet(0xa2, [0, 2, ...words(mine)])));
        clearInterval(watch); posts.forEach(x => x.close()); posts = [];
      }
    };
    const hail = () => { if (line.readyState === "connecting") line.send("?"); }, knock = setInterval(hail, 1000); // Klopfen, bis die andere Seite auch zuhört
    rooms.set(mine, {hail, got(box, from) {
      into = into.then(async () => {
        const [, who, number, text] = /^([01])(\d+)\|(.*)$/s.exec(read.decode(await crypto.subtle.decrypt({name: "AES-GCM", iv: box.subarray(0, 12)}, await secret, box.subarray(12)))) || [];
        if (+who !== 1 - side || !(+number > last) || line.readyState === "closed") return; last = +number; via = from; at = Date.now();
        if (text === "?") line.send("!"); if (line.readyState === "connecting") { line.readyState = "open"; clearInterval(knock); line.onopen?.(); } if (text.length > 1) line.onmessage?.({data: text});
      }).catch(() => {}); // Fremdes lässt sich nicht entschlüsseln
    }});
    if (posts.length) posts.forEach(x => x.send(listen(mine))); else { posts = RELAYS.map(post); watch = setInterval(() => posts.forEach(x => x.check()), 1000); }
    return line;
  }
  return {
    open, up: () => posts.some(x => x.on), renew: () => posts.forEach(x => x.connect()),
    async pair() { try { const {privateKey, publicKey} = await crypto.subtle.generateKey(CURVE, false, ["deriveKey"]); return {privateKey, key: btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey("raw", publicKey))))}; } catch (e) { return null; } },
    isRoom: r => typeof r === "string" && /^[\da-f]{24}$/.test(r), isKey: k => typeof k === "string" && /^[\w+/]{87}=$/.test(k)
  };
})();
