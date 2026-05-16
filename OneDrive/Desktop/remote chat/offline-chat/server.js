const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process'); // Allows server to run terminal commands

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 5e7 });

app.use(express.static('public'));

let chatHistory = [];
let globalUrl = null; // Will store the Cloudflare link once generated

function getLocalIpAddress() {
    const interfaces = os.networkInterfaces();
    for (const devName in interfaces) {
        const iface = interfaces[devName];
        for (let i = 0; i < iface.length; i++) {
            const alias = iface[i];
            if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) return alias.address;
        }
    }
    return '127.0.0.1';
}

const PORT = 3000;
const IP_ADDRESS = getLocalIpAddress();

// API now sends BOTH the local IP and the Global Cloudflare link to the frontend
app.get('/api/info', (req, res) => {
    res.json({ ip: IP_ADDRESS, port: PORT, onlineUrl: globalUrl });
});

io.on('connection', (socket) => {
    socket.emit('chat history', chatHistory);
    socket.on('chat message', (data) => {
        data.id = crypto.randomUUID(); 
        chatHistory.push(data);
        if (chatHistory.length > 100) chatHistory.shift(); 
        io.emit('chat message', data);
    });
});

server.listen(PORT, '0.0.0.0', () => {
    console.clear();
    console.log(`\n=========================================`);
    console.log(`      🚀 AIRCHAT SERVER IS RUNNING!      `);
    console.log(`=========================================\n`);
    console.log(`🏠 [LOCAL/OFFLINE] - For you & people on your Wi-Fi:`);
    console.log(`👉 http://${IP_ADDRESS}:${PORT}\n`);
    console.log(`⏳ Generating Online Cloudflare Link for long-distance friends...`);

    // Automate the Cloudflare Tunnel command!
    const tunnel = spawn('npx', ['untun@latest', 'tunnel', `http://localhost:${PORT}`], { shell: true });

    tunnel.stdout.on('data', (data) => {
        const output = data.toString();
        // Look for the Cloudflare link in the terminal output
        const match = output.match(/https:\/\/[a-zA-Z0-9-]+\.(trycloudflare\.com|untun\.dev)/);
        if (match) {
            globalUrl = match[0]; // Save it so the frontend Invite button can use it!
            console.log(`\n🌍 [ONLINE/GLOBAL] - Send this link to anyone in the world:`);
            console.log(`👉 ${globalUrl}`);
            console.log(`\n=========================================\n`);
        }
    });
});