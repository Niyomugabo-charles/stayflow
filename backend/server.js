const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const { Server } = require('socket.io');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('./config/database');
const errorHandler = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./routes/authRoutes');
const roomRoutes = require('./routes/roomRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const guestRoutes = require('./routes/guestRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
    cors: {
        origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000', 'http://localhost:5000', 'http://localhost:5500'],
        methods: ['GET', 'POST'],
        credentials: true
    }
});

app.set('io', io);

// ===== SECURITY MIDDLEWARE =====
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
}));

// CORS
app.use(cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000', 'http://localhost:5000', 'http://localhost:5500'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: (parseInt(process.env.RATE_LIMIT_WINDOW) || 15) * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
    message: { success: false, error: 'Too many requests, please try again later' },
    standardHeaders: true,
    legacyHeaders: false
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { success: false, error: 'Too many login attempts, please try again later' }
});

app.use('/api/', limiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// NoSQL injection prevention
app.use(mongoSanitize());

// HTTP parameter pollution prevention
app.use(hpp());

// Compression
app.use(compression());

// Logging
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// Session management
app.use(session({
    secret: process.env.SESSION_SECRET || 'stayflow-session-secret',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: process.env.MONGO_URI,
        ttl: 24 * 60 * 60,
        autoRemove: 'native'
    }),
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000,
        sameSite: 'lax'
    }
}));

// ===== STATIC FILES =====
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ===== API ROUTES =====
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/guests', guestRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// Flat API routes for compatibility with frontend
app.use('/api/transactions', (req, res, next) => {
    const adminController = require('./controllers/adminController');
    return adminController.getTransactionsFlat(req, res, next);
});

app.use('/api/logs', (req, res, next) => {
    const adminController = require('./controllers/adminController');
    return adminController.getLogs(req, res, next);
});

app.use('/api/order-delivered', (req, res, next) => {
    const orderController = require('./controllers/orderController');
    return orderController.markDelivered(req, res, next);
});

// ===== FRONTEND PAGE ROUTES =====
const serveHTMLFile = (filename) => {
    return (req, res) => {
        const filePath = path.join(__dirname, '..', 'frontend', filename);
        if (fs.existsSync(filePath)) {
            res.sendFile(filePath);
        } else {
            res.status(404).sendFile(path.join(__dirname, '..', 'frontend', '404.html'));
        }
    };
};

const pageRoutes = [
    ['/', 'index.html'],
    ['/index', 'index.html'],
    ['/login', 'login.html'],
    ['/register', 'register.html'],
    ['/admin-dashboard', 'admin-dashboard.html'],
    ['/reception', 'reception.html'],
    ['/dashboard', 'dashboard.html'],
    ['/profile', 'profile.html'],
    ['/events', 'events.html'],
    ['/event-detail', 'event-detail.html'],
    ['/checkout', 'checkout.html'],
    ['/contact', 'contact.html'],
    ['/help', 'help.html'],
    ['/about', 'about.html'],
    ['/terms', 'terms.html'],
    ['/privacy', 'privacy.html'],
    ['/faq', 'faq.html'],
    ['/tickets', 'tickets.html'],
    ['/forgot-password', 'forgot-password.html'],
    ['/reset-password', 'reset-password.html'],
    ['/verify-email', 'verify-email.html'],
    ['/organiser-application', 'organiser-application.html'],
    ['/organiser-dashboard', 'organiser-dashboard.html'],
];

pageRoutes.forEach(([route, file]) => {
    app.get(route, serveHTMLFile(file));
    if (!route.endsWith('.html')) {
        app.get(`${route}.html`, serveHTMLFile(file));
    }
});

// ===== HEALTH CHECK =====
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        service: 'StayFlow Backend',
        version: '2.0.0',
        timestamp: new Date(),
        uptime: process.uptime(),
        database: require('mongoose').connection.readyState === 1 ? 'connected' : 'disconnected'
    });
});

// ===== 404 HANDLERS =====
app.use('/api/*', (req, res) => {
    res.status(404).json({ success: false, error: 'API route not found' });
});

app.use('*', (req, res) => {
    const fourOhFour = path.join(__dirname, '..', 'frontend', '404.html');
    if (fs.existsSync(fourOhFour)) {
        res.status(404).sendFile(fourOhFour);
    } else {
        res.status(404).json({ error: 'Page not found' });
    }
});

// ===== ERROR HANDLER =====
app.use(errorHandler);

// ===== SOCKET.IO EVENTS =====
io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.on('room-status-update', async (data) => {
        io.emit('room-update', data);
    });

    socket.on('new-service-order', async (data) => {
        io.emit('new-order', data);
    });

    socket.on('emergency', async (data) => {
        io.emit('emergency-alert', data);
        const AuditLog = require('./models/AuditLog');
        await AuditLog.create({
            actionType: 'emergency',
            description: `Emergency alert from Room ${data.room_number}: ${data.message || 'Emergency bell pressed'}`,
            entityType: 'room',
            roomId: data.room_id
        });
    });

    socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
    });
});

// ===== AUTO-CLEANING TIMER =====
setInterval(async () => {
    try {
        const Room = require('./models/Room');
        const cleaningRooms = await Room.find({
            status: 3,
            cleaningEndTime: { $lte: new Date() }
        });

        for (const room of cleaningRooms) {
            room.status = 1;
            room.cleaningEndTime = null;
            room.lastCleaned = new Date();
            await room.save();

            io.emit('room-update', {
                room_id: room._id,
                status: 1,
                is_online: room.isOnline ? 1 : 0
            });

            console.log(`Room ${room.roomNumber} auto-cleaned and set to available`);
        }
    } catch (err) {
        console.error('Auto-cleaning error:', err.message);
    }
}, 60 * 1000);

// ===== START SERVER =====
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        // Create upload directories
        const uploadDirs = ['uploads', 'uploads/rooms', 'uploads/guests', 'uploads/documents'];
        uploadDirs.forEach(dir => {
            const dirPath = path.join(__dirname, '..', dir);
            if (!fs.existsSync(dirPath)) {
                fs.mkdirSync(dirPath, { recursive: true });
            }
        });

        server.listen(PORT, () => {
            console.log(`\nStayFlow Server running on port ${PORT}`);
            console.log(`API URL: http://localhost:${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log(`Database: MongoDB (stayflow)`);
            console.log(`Socket.IO: Real-time updates enabled`);
            console.log(`Security: Helmet, CORS, Rate Limiting, Session, Sanitization`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();

module.exports = { app, server, io };
