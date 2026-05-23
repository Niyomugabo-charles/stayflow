const Room = require('../models/Room');
const AuditLog = require('../models/AuditLog');

exports.getAllRooms = async (req, res) => {
    try {
        const { status, type, minPrice, maxPrice, floor, available } = req.query;
        const filter = {};

        if (status !== undefined) filter.status = parseInt(status);
        if (type) filter.type = type;
        if (floor) filter.floor = parseInt(floor);
        if (available === 'true') filter.status = 1;
        if (minPrice || maxPrice) {
            filter.price = {};
            if (minPrice) filter.price.$gte = parseFloat(minPrice);
            if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
        }

        const rooms = await Room.find(filter)
            .populate('currentGuest', 'firstName lastName phone')
            .populate('currentBooking', 'bookingNumber checkIn checkOut')
            .sort({ roomNumber: 1 });

        res.json(rooms);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getRoomById = async (req, res) => {
    try {
        const room = await Room.findById(req.params.id)
            .populate('currentGuest')
            .populate('currentBooking');

        if (!room) {
            return res.status(404).json({ success: false, error: 'Room not found' });
        }
        res.json({ success: true, room });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.createRoom = async (req, res) => {
    try {
        const { roomNumber, price, type, floor, capacity, amenities, description } = req.body;

        const existingRoom = await Room.findOne({ roomNumber });
        if (existingRoom) {
            return res.status(400).json({ success: false, error: 'Room number already exists' });
        }

        const room = await Room.create({
            roomNumber,
            price,
            type: type || 'standard',
            floor: floor || Math.floor(roomNumber / 100) || 1,
            capacity: capacity || 2,
            amenities: amenities || ['wifi', 'tv', 'air_conditioning'],
            description
        });

        if (req.app.get('io')) {
            req.app.get('io').emit('room-added', { room });
        }

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'room_create',
            description: `Room ${roomNumber} added to system ($${price})`,
            entityType: 'room',
            entityId: room._id,
            roomId: room._id,
            amount: price
        });

        res.status(201).json({ success: true, room });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.updateRoom = async (req, res) => {
    try {
        const { roomNumber, price, type, floor, capacity, amenities, description, notes } = req.body;
        const roomId = req.params.id || req.body.room_id;

        const room = await Room.findById(roomId);
        if (!room) {
            return res.status(404).json({ success: false, error: 'Room not found' });
        }

        const oldValues = { roomNumber: room.roomNumber, price: room.price };

        if (roomNumber) room.roomNumber = roomNumber;
        if (price !== undefined) room.price = price;
        if (type) room.type = type;
        if (floor) room.floor = floor;
        if (capacity) room.capacity = capacity;
        if (amenities) room.amenities = amenities;
        if (description !== undefined) room.description = description;
        if (notes !== undefined) room.notes = notes;

        await room.save();

        if (req.app.get('io')) {
            req.app.get('io').emit('room-update', {
                room_id: room._id,
                status: room.status,
                is_online: room.isOnline ? 1 : 0
            });
        }

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'room_update',
            description: `Room ${room.roomNumber} updated`,
            entityType: 'room',
            entityId: room._id,
            roomId: room._id,
            oldValues,
            newValues: { roomNumber: room.roomNumber, price: room.price }
        });

        res.json({ success: true, room });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.deleteRoom = async (req, res) => {
    try {
        const room = await Room.findById(req.params.id);
        if (!room) {
            return res.status(404).json({ success: false, error: 'Room not found' });
        }

        if (room.status === 2) {
            return res.status(400).json({ success: false, error: 'Cannot delete an occupied room' });
        }

        const roomNumber = room.roomNumber;
        await Room.findByIdAndDelete(req.params.id);

        if (req.app.get('io')) {
            req.app.get('io').emit('room-deleted', { room_id: req.params.id, roomNumber });
        }

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'room_delete',
            description: `Room ${roomNumber} permanently deleted`,
            entityType: 'room',
            entityId: req.params.id,
            roomId: req.params.id
        });

        res.json({ success: true, message: `Room ${roomNumber} deleted successfully` });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.updateRoomStatus = async (req, res) => {
    try {
        const { room_id, status } = req.body;

        const room = await Room.findById(room_id);
        if (!room) {
            return res.status(404).json({ success: false, error: 'Room not found' });
        }

        const oldStatus = room.status;
        room.status = status;

        if (status === 3) {
            room.cleaningEndTime = new Date(Date.now() + 15 * 60 * 1000);
        } else {
            room.cleaningEndTime = null;
        }

        if (status === 1) {
            room.lastCleaned = new Date();
            room.currentGuest = null;
            room.currentBooking = null;
        }

        await room.save();

        const statusNames = { 0: 'OFFLINE', 1: 'AVAILABLE', 2: 'OCCUPIED', 3: 'CLEANING' };

        if (req.app.get('io')) {
            req.app.get('io').emit('room-update', {
                room_id: room._id,
                status: room.status,
                is_online: room.isOnline ? 1 : 0,
                timer: status === 3 ? 15 : undefined
            });
        }

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'room_status_change',
            description: `Room ${room.roomNumber} status: ${statusNames[oldStatus]} -> ${statusNames[status]}`,
            entityType: 'room',
            entityId: room._id,
            roomId: room._id,
            oldValues: { status: oldStatus },
            newValues: { status }
        });

        res.json({ success: true, room });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.toggleOnline = async (req, res) => {
    try {
        const { room_id, is_online } = req.body;

        const room = await Room.findById(room_id);
        if (!room) {
            return res.status(404).json({ success: false, error: 'Room not found' });
        }

        room.isOnline = is_online === 1;
        if (!room.isOnline) room.status = 0;
        else if (room.status === 0) room.status = 1;

        await room.save();

        if (req.app.get('io')) {
            req.app.get('io').emit('room-update', {
                room_id: room._id,
                status: room.status,
                is_online: room.isOnline ? 1 : 0
            });
        }

        res.json({ success: true, room });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getAvailableRooms = async (req, res) => {
    try {
        const rooms = await Room.find({ status: 1, isOnline: true }).sort({ roomNumber: 1 });
        res.json(rooms);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getRoomStats = async (req, res) => {
    try {
        const total = await Room.countDocuments();
        const available = await Room.countDocuments({ status: 1 });
        const occupied = await Room.countDocuments({ status: 2 });
        const cleaning = await Room.countDocuments({ status: 3 });
        const offline = await Room.countDocuments({ status: 0 });
        const occupancyRate = total > 0 ? Math.round((occupied / total) * 100) : 0;

        res.json({
            success: true,
            stats: { total, available, occupied, cleaning, offline, occupancyRate }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
