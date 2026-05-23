const Order = require('../models/Order');
const Room = require('../models/Room');
const Transaction = require('../models/Transaction');
const AuditLog = require('../models/AuditLog');

exports.createOrder = async (req, res) => {
    try {
        const { room, roomNumber, itemName, itemCategory, quantity, price, notes, photoUrl, priority } = req.body;

        const roomDoc = await Room.findById(room);
        if (!roomDoc) {
            return res.status(404).json({ success: false, error: 'Room not found' });
        }

        const order = await Order.create({
            room,
            roomNumber: roomNumber || roomDoc.roomNumber,
            guest: roomDoc.currentGuest,
            itemName,
            itemCategory: itemCategory || 'other',
            quantity: quantity || 1,
            price: price || 0,
            notes,
            photoUrl,
            priority: priority || 'normal'
        });

        if (req.app.get('io')) {
            req.app.get('io').emit('new-order', {
                id: order._id,
                room_id: room,
                room_number: order.roomNumber,
                item_name: itemName,
                photo_url: photoUrl,
                timestamp: order.createdAt,
                status: 'pending'
            });
        }

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'order_create',
            description: `Service order: ${itemName} for Room ${order.roomNumber}`,
            entityType: 'order',
            entityId: order._id,
            roomId: room,
            amount: order.totalPrice
        });

        res.status(201).json({ success: true, order });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getAllOrders = async (req, res) => {
    try {
        const { status, room, page = 1, limit = 50 } = req.query;
        const filter = {};
        if (status) filter.status = status;
        if (room) filter.room = room;

        const orders = await Order.find(filter)
            .populate('room', 'roomNumber')
            .populate('guest', 'firstName lastName')
            .populate('assignedTo', 'firstName lastName')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await Order.countDocuments(filter);

        res.json({
            success: true,
            orders,
            pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getActiveOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            status: { $in: ['pending', 'preparing', 'delivering'] }
        })
            .populate('room', 'roomNumber')
            .populate('guest', 'firstName lastName')
            .sort({ createdAt: -1 });

        res.json(orders);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.markDelivered = async (req, res) => {
    try {
        const { order_id } = req.body;
        const order = await Order.findById(order_id || req.params.id);

        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        order.status = 'delivered';
        order.deliveredAt = new Date();
        order.deliveredBy = req.user ? req.user._id : null;
        await order.save();

        if (order.totalPrice > 0) {
            await Transaction.create({
                room: order.room,
                guest: order.guest,
                roomNumber: order.roomNumber,
                amount: order.totalPrice,
                type: 'service_order',
                status: 'paid',
                method: 'cash',
                description: `Service: ${order.itemName} (x${order.quantity})`,
                processedBy: req.user ? req.user._id : null
            });
        }

        if (req.app.get('io')) {
            req.app.get('io').emit('order-update', {
                order_id: order._id,
                status: 'delivered'
            });
        }

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'order_delivered',
            description: `Order delivered: ${order.itemName} to Room ${order.roomNumber}`,
            entityType: 'order',
            entityId: order._id,
            roomId: order.room,
            amount: order.totalPrice
        });

        res.json({ success: true, order });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.cancelOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        if (order.status === 'delivered') {
            return res.status(400).json({ success: false, error: 'Cannot cancel delivered order' });
        }

        order.status = 'cancelled';
        await order.save();

        if (req.app.get('io')) {
            req.app.get('io').emit('order-update', {
                order_id: order._id,
                status: 'cancelled'
            });
        }

        res.json({ success: true, order });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
