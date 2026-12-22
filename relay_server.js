const { createWsRelayServer } = require("@trystero-p2p/ws-relay/server");

createWsRelayServer({ port: 8765 });
console.log("relay on ws://localhost:8765");
