const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const os = require('os');

const { CONSTANTS } = require('./config/constants');
const quizRoutes = require('./routes/quizRoutes');
const questionRoutes = require('./routes/questionRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const { initializeSocket } = require('./sockets/gameSocket');
const { initDatabase } = require('./db/database');

// Database will be initialized asynchronously before server starts

const app = express();
const server = http.createServer(app);

// Socket.IO with permissive CORS for LAN
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/quizzes', quizRoutes);
app.use('/api/quizzes/:quizId/questions', questionRoutes);
app.use('/api/questions', questionRoutes); // Direct question access
app.use('/api/sessions', sessionRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        uptime: process.uptime(),
        lanIP: getLanIP(),
        port: CONSTANTS.SERVER_PORT
    });
});

// Serve participant client in production
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDistPath));

// Fallback to index.html for SPA routing
app.get('*', (req, res, next) => {
    // Don't serve index.html for API routes
    if (req.path.startsWith('/api')) return next();

    const indexPath = path.join(clientDistPath, 'index.html');
    const fs = require('fs');
    if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
    } else {
        res.status(200).json({
            message: 'ZENQuiz Server is running',
            lanIP: getLanIP(),
            port: CONSTANTS.SERVER_PORT
        });
    }
});

// Initialize Socket.IO handlers
initializeSocket(io);

/**
 * Get the LAN IP address of this machine
 */
function getLanIP() {
    const interfaces = os.networkInterfaces();
    for (const name in interfaces) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return '127.0.0.1';
}

/**
 * Start the server
 */
async function startServer(port) {
    // Initialize database (loads WASM, runs migrations)
    await initDatabase();

    const serverPort = port || CONSTANTS.SERVER_PORT;
    return new Promise((resolve) => {
        server.listen(serverPort, CONSTANTS.SERVER_HOST, () => {
            const lanIP = getLanIP();
            console.log('');
            console.log('  ╔════════════════════════════════════════╗');
            console.log('  ║          🎯 ZENQuiz Server             ║');
            console.log('  ╠════════════════════════════════════════╣');
            console.log(`  ║  Local:  http://localhost:${serverPort}        ║`);
            console.log(`  ║  LAN:    http://${lanIP}:${serverPort}   ║`);
            console.log('  ╚════════════════════════════════════════╝');
            console.log('');
            resolve({ port: serverPort, lanIP, server });
        });
    });
}

// If run directly (not from Electron)
if (require.main === module) {
    startServer().catch(console.error);
}

module.exports = { app, server, io, startServer, getLanIP };
