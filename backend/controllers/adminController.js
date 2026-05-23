const User = require('../models/User');
const Room = require('../models/Room');
const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const Guest = require('../models/Guest');
const Order = require('../models/Order');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');

exports.getDashboardStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalRooms = await Room.countDocuments();
        const availableRooms = await Room.countDocuments({ status: 1 });
        const occupiedRooms = await Room.countDocuments({ status: 2 });
        const cleaningRooms = await Room.countDocuments({ status: 3 });
        const totalGuests = await Guest.countDocuments();
        const totalBookings = await Booking.countDocuments();
        const activeBookings = await Booking.countDocuments({ status: { $in: ['confirmed', 'checked_in'] } });
        const totalOrders = await Order.countDocuments();
        const pendingOrders = await Order.countDocuments({ status: 'pending' });
        const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

        // Revenue calculations
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const weekStart = new Date(today);
        weekStart.setDate(weekStart.getDate() - weekStart.getDay());

        const todayRevenue = await Transaction.aggregate([
            { $match: { status: 'paid', createdAt: { $gte: today } } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        const weeklyRevenue = await Transaction.aggregate([
            { $match: { status: 'paid', createdAt: { $gte: weekStart } } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        const totalRevenue = await Transaction.aggregate([
            { $match: { status: 'paid' } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        // Monthly revenue for charts
        const monthlyRevenue = await Transaction.aggregate([
            { $match: { status: 'paid' } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
                    revenue: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } },
            { $limit: 12 }
        ]);

        // Revenue by type
        const revenueByType = await Transaction.aggregate([
            { $match: { status: 'paid' } },
            { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } }
        ]);

        res.json({
            success: true,
            total_users: totalUsers,
            total_rooms: totalRooms,
            available_rooms: availableRooms,
            occupied_rooms: occupiedRooms,
            cleaning_rooms: cleaningRooms,
            total_guests: totalGuests,
            total_bookings: totalBookings,
            active_bookings: activeBookings,
            total_orders: totalOrders,
            pending_orders: pendingOrders,
            occupancy_rate: occupancyRate,
            today_revenue: todayRevenue[0]?.total || 0,
            weekly_revenue: weeklyRevenue[0]?.total || 0,
            total_revenue: totalRevenue[0]?.total || 0,
            monthly_revenue: monthlyRevenue.map(m => ({ month: m._id, revenue: m.revenue, count: m.count })),
            revenue_by_type: revenueByType
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getAllUsers = async (req, res) => {
    try {
        const { role, search, page = 1, limit = 20 } = req.query;
        const filter = {};
        if (role) filter.role = role;
        if (search) {
            filter.$or = [
                { firstName: { $regex: search, $options: 'i' } },
                { lastName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        const users = await User.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await User.countDocuments(filter);

        res.json({
            success: true,
            users,
            pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }
        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { role },
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        await AuditLog.create({
            user: req.user._id,
            actionType: 'system',
            description: `User ${user.email} role changed to ${role}`,
            entityType: 'user',
            entityId: user._id
        });

        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.suspendUser = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { isSuspended: true },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        await AuditLog.create({
            user: req.user._id,
            actionType: 'user_suspend',
            description: `User ${user.email} suspended`,
            entityType: 'user',
            entityId: user._id
        });

        res.json({ success: true, user, message: 'User suspended' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.unsuspendUser = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { isSuspended: false, failedLoginAttempts: 0, lockedUntil: null },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        await AuditLog.create({
            user: req.user._id,
            actionType: 'user_unsuspend',
            description: `User ${user.email} unsuspended`,
            entityType: 'user',
            entityId: user._id
        });

        res.json({ success: true, user, message: 'User unsuspended' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        if (user.role === 'admin') {
            return res.status(400).json({ success: false, error: 'Cannot delete admin users' });
        }

        await User.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'User deleted' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getTransactions = async (req, res) => {
    try {
        const { type, status, page = 1, limit = 50 } = req.query;
        const filter = {};
        if (type) filter.type = type;
        if (status) filter.status = status;

        const transactions = await Transaction.find(filter)
            .populate('room', 'roomNumber')
            .populate('guest', 'firstName lastName')
            .populate('processedBy', 'firstName lastName')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await Transaction.countDocuments(filter);

        res.json({
            success: true,
            transactions,
            pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getTransactionsFlat = async (req, res) => {
    try {
        const transactions = await Transaction.find()
            .populate('room', 'roomNumber')
            .sort({ createdAt: -1 })
            .limit(100);

        const flatTransactions = transactions.map((t, index) => ({
            id: index + 1,
            time: t.createdAt,
            room_number: t.roomNumber || (t.room ? t.room.roomNumber : 0),
            amount: t.amount,
            type: t.type,
            status: t.status,
            method: t.method,
            days: t.days
        }));

        res.json(flatTransactions);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getLogs = async (req, res) => {
    try {
        const { page = 1, limit = 100 } = req.query;

        const logs = await AuditLog.find()
            .populate('user', 'firstName lastName email')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        res.json(logs);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getRecentActivities = async (req, res) => {
    try {
        const activities = await AuditLog.find()
            .populate('user', 'firstName lastName')
            .sort({ createdAt: -1 })
            .limit(20);

        const formatted = activities.map(a => ({
            type: a.entityType || 'system',
            user: a.user ? a.user.fullName : 'System',
            action: a.description,
            created_at: a.createdAt
        }));

        res.json(formatted);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ user: req.user._id })
            .sort({ createdAt: -1 })
            .limit(50);

        res.json({ success: true, notifications });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.markNotificationRead = async (req, res) => {
    try {
        await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
