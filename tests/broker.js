// Broker MQTT local para las pruebas: node broker.js 8888
const aedes=require('aedes')();const {WebSocketServer,createWebSocketStream}=require('ws');
const port=+process.argv[2]||8888;
const wss=new WebSocketServer({host:'127.0.0.1',port,handleProtocols:(p)=>p.has('mqtt')?'mqtt':false});
wss.on('connection',ws=>{aedes.handle(createWebSocketStream(ws));});
console.log('broker',port);
