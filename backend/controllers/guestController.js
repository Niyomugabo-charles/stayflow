const Guest = require('../models/Guest');
const Booking = require('../models/Booking');
const AuditLog = require('../models/AuditLog');

exports.createGuest = async (req, res) => {
    try {
        const guest = await Guest.create(req.body);

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'guest_create',
            description: `New guest registered: ${guest.fullName}`,
            entityType: 'guest',
            entityId: guest._id
        });

        res.status(201).json({ success: true, guest });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getAllGuests = async (req, res) => {
    try {
        const { search, vip, page = 1, limit = 20 } = req.query;
        const filter = {};

        if (search) {
            filter.$or = [
                { firstName: { $regex: search, $options: 'i' } },
                { lastName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } }
            ];
        }
        if (vip === 'true') filter.vipStatus = true;

        const guests = await Guest.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await Guest.countDocuments(filter);

        res.json({
            success: true,
            guests,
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

exports.getGuestById = async (req, res) => {
    try {
        const guest = await Guest.findById(req.params.id);
        if (!guest) {
            return res.status(404).json({ success: false, error: 'Guest not found' });
        }

        const bookings = await Booking.find({ guest: guest._id })
            .populate('room', 'roomNumber type price')
            .sort({ createdAt: -1 })
            .limit(10);

        res.json({ success: true, guest, bookings });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.updateGuest = async (req, res) => {
    try {
        const guest = await Guest.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!guest) {
            return res.status(404).json({ success: false, error: 'Guest not found' });
        }

        await AuditLog.create({
            user: req.user ? req.user._id : null,
            actionType: 'guest_update',
            description: `Guest ${guest.fullName} profile updated`,
            entityType: 'guest',
            entityId: guest._id
        });

        res.json({ success: true, guest });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.deleteGuest = async (req, res) => {
    try {
        const activeBookings = await Booking.findOne({
            guest: req.params.id,
            status: { $in: ['confirmed', 'checked_in'] }
        });

        if (activeBookings) {
            return res.status(400).json({ success: false, error: 'Cannot delete guest with active bookings' });
        }

        const guest = await Guest.findByIdAndDelete(req.params.id);
        if (!guest) {
            return res.status(404).json({ success: false, error: 'Guest not found' });
        }

        res.json({ success: true, message: 'Guest deleted' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.searchGuests = async (req, res) => {
    try {
        const { q } = req.query;
        if (!q) {
            return res.json({ success: true, guests: [] });
        }

        const guests = await Guest.find({
            $or: [
                { firstName: { $regex: q, $options: 'i' } },
                { lastName: { $regex: q, $options: 'i' } },
                { phone: { $regex: q, $options: 'i' } },
                { email: { $regex: q, $options: 'i' } }
            ]
        }).limit(10);

        res.json({ success: true, guests });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
