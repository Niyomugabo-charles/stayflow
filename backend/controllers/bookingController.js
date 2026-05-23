const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Guest = require('../models/Guest');
const Transaction = require('../models/Transaction');
const AuditLog = require('../models/AuditLog');

exports.createBooking = async (req, res) => {
    try {
        const { guest, room, checkIn, checkOut, adults, children, paymentMethod, specialRequests, discount } = req.body;

        const roomDoc = await Room.findById(room);
        if (!roomDoc) {
            return res.status(404).json({ success: false, error: 'Room not found' });
        }
        if (roomDoc.status !== 1) {
            return res.status(400).json({ success: false, error: 'Room is not available' });
        }

        const guestDoc = await Guest.findById(guest);
        if (!guestDoc) {
            return res.status(404).json({ success: false, error: 'Guest not found' });
        }

        const checkInDate = new Date(checkIn);
        const checkOutDate = new Date(checkOut);
        const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
        if (nights < 1) {
            return res.status(400).json({ success: false, error: 'Check-out must be after check-in' });
        }

        const conflictingBooking = await Booking.findOne({
            room,
            status: { $in: ['confirmed', 'checked_in'] },
            $or: [
                { checkIn: { $lt: checkOutDate }, checkOut: { $gt: checkInDate } }
            ]
        });
        if (conflictingBooking) {
            return res.status(400).json({ success: false, error: 'Room is already booked for these dates' });
        }

        const roomRate = roomDoc.price;
        const subtotal = roomRate * nights;
        const discountAmount = discount || 0;
        const tax = Math.round(subtotal * 0.18 * 100) / 100;
        const totalAmount = subtotal - discountAmount + tax;

        const booking = await Booking.create({
            guest,
            room,
            checkIn: checkInDate,
            checkOut: checkOutDate,
            nights,
            adults: adults || 1,
            children: children || 0,
            roomRate,
            totalAmount,
            discount: discountAmount,
            tax,
            paymentMethod: paymentMethod || 'cash',
            specialRequests,
            status: 'confirmed',
            createdBy: req.user ? req.user._id : null
        });

        roomDoc.status = 2;
        roomDoc.currentGuest = guest;
        roomDoc.currentBooking = booking._id;
        await roomDoc.save();

        guestDoc.totalStays += 1;
        guestDoc.totalSpent += totalAmount;
        await guestDoc.save();

        await Transaction.create({
            booking: booking._id,
            room: roomDoc._id,
            guest,
            roomNumber: roomDoc.roomNumber,
            amount: totalAmount,
            type: 'room_payment',
            status: paymentMethod ? 'paid' : 'pending',
            method: paymentMethod || 'cash',
            days: nights,
            description: `Room ${roomDoc.roomNumber} booking for ${nights} night(s)`,
            processedBy: req.user ? req.user._id : null
        });

        if (req.app.get('io')) {
            req.app.get('io').emit('room-update', {
                room_id: roomDoc._id,
                status: 2,
                is_online: roomDoc.isOnline ? 1 : 0
            });
            req.app.get('io').emit('transaction-event', {
                type: 'booking',
                room_number: roomDoc.roomNumber,
                amount: totalAmount
            });
        }

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'booking_create',
            description: `Booking ${booking.bookingNumber} created for Room ${roomDoc.roomNumber} - ${guestDoc.fullName}`,
            entityType: 'booking',
            entityId: booking._id,
            roomId: roomDoc._id,
            amount: totalAmount
        });

        const populatedBooking = await Booking.findById(booking._id)
            .populate('guest', 'firstName lastName phone email')
            .populate('room', 'roomNumber type price');

        res.status(201).json({ success: true, booking: populatedBooking });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getAllBookings = async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;
        const filter = {};
        if (status) filter.status = status;

        const bookings = await Booking.find(filter)
            .populate('guest', 'firstName lastName phone email')
            .populate('room', 'roomNumber type price')
            .populate('createdBy', 'firstName lastName')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await Booking.countDocuments(filter);

        res.json({
            success: true,
            bookings,
            pagination: {
                total,
                page: parseInt(page),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getBookingById = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id)
            .populate('guest')
            .populate('room')
            .populate('createdBy', 'firstName lastName');

        if (!booking) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }
        res.json({ success: true, booking });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.checkIn = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id).populate('room').populate('guest');
        if (!booking) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }

        if (booking.status !== 'confirmed') {
            return res.status(400).json({ success: false, error: 'Booking cannot be checked in' });
        }

        booking.status = 'checked_in';
        booking.actualCheckIn = new Date();
        await booking.save();

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'check_in',
            description: `Guest ${booking.guest.fullName} checked into Room ${booking.room.roomNumber}`,
            entityType: 'booking',
            entityId: booking._id,
            roomId: booking.room._id,
            amount: booking.totalAmount
        });

        res.json({ success: true, booking });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.checkOut = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id).populate('room').populate('guest');
        if (!booking) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }

        if (!['confirmed', 'checked_in'].includes(booking.status)) {
            return res.status(400).json({ success: false, error: 'Booking cannot be checked out' });
        }

        booking.status = 'checked_out';
        booking.actualCheckOut = new Date();
        await booking.save();

        const room = await Room.findById(booking.room._id);
        room.status = 3;
        room.cleaningEndTime = new Date(Date.now() + 15 * 60 * 1000);
        room.currentGuest = null;
        room.currentBooking = null;
        await room.save();

        if (req.app.get('io')) {
            req.app.get('io').emit('room-update', {
                room_id: room._id,
                status: 3,
                timer: 15
            });
        }

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'check_out',
            description: `Guest ${booking.guest.fullName} checked out of Room ${room.roomNumber}`,
            entityType: 'booking',
            entityId: booking._id,
            roomId: room._id,
            amount: booking.totalAmount
        });

        res.json({ success: true, booking });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.cancelBooking = async (req, res) => {
    try {
        const { reason } = req.body;
        const booking = await Booking.findById(req.params.id).populate('room');

        if (!booking) {
            return res.status(404).json({ success: false, error: 'Booking not found' });
        }

        if (['checked_out', 'cancelled'].includes(booking.status)) {
            return res.status(400).json({ success: false, error: 'Booking cannot be cancelled' });
        }

        booking.status = 'cancelled';
        booking.cancellationReason = reason;
        booking.cancelledBy = req.user ? req.user._id : null;
        booking.cancelledAt = new Date();
        await booking.save();

        const room = await Room.findById(booking.room._id);
        room.status = 1;
        room.currentGuest = null;
        room.currentBooking = null;
        await room.save();

        if (req.app.get('io')) {
            req.app.get('io').emit('room-update', {
                room_id: room._id,
                status: 1
            });
        }

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'booking_cancel',
            description: `Booking ${booking.bookingNumber} cancelled. Reason: ${reason || 'Not specified'}`,
            entityType: 'booking',
            entityId: booking._id,
            roomId: room._id
        });

        res.json({ success: true, booking, message: 'Booking cancelled' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
