const mongoose = require('mongoose');
const crypto = require('crypto');

const bookingSchema = new mongoose.Schema({
    bookingNumber: {
        type: String,
        unique: true,
        default: () => `BK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
    },
    guest: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Guest',
        required: [true, 'Guest is required']
    },
    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room',
        required: [true, 'Room is required']
    },
    checkIn: {
        type: Date,
        required: [true, 'Check-in date is required']
    },
    checkOut: {
        type: Date,
        required: [true, 'Check-out date is required']
    },
    actualCheckIn: Date,
    actualCheckOut: Date,
    nights: {
        type: Number,
        min: 1
    },
    adults: {
        type: Number,
        default: 1,
        min: 1
    },
    children: {
        type: Number,
        default: 0,
        min: 0
    },
    roomRate: {
        type: Number,
        required: true,
        min: 0
    },
    totalAmount: {
        type: Number,
        required: true,
        min: 0
    },
    discount: {
        type: Number,
        default: 0,
        min: 0
    },
    tax: {
        type: Number,
        default: 0,
        min: 0
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled', 'no_show'],
        default: 'pending'
    },
    paymentStatus: {
        type: String,
        enum: ['unpaid', 'partial', 'paid', 'refunded'],
        default: 'unpaid'
    },
    paymentMethod: {
        type: String,
        enum: ['cash', 'card', 'bank_transfer', 'mobile_money', 'online'],
        default: 'cash'
    },
    specialRequests: {
        type: String,
        maxlength: 1000
    },
    accessCode: {
        type: String,
        default: () => Math.floor(100000 + Math.random() * 900000).toString()
    },
    qrCode: String,
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    cancellationReason: String,
    cancelledAt: Date
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

bookingSchema.pre('save', function (next) {
    if (this.checkIn && this.checkOut) {
        const diffTime = Math.abs(new Date(this.checkOut) - new Date(this.checkIn));
        this.nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (this.nights < 1) this.nights = 1;
    }
    next();
});

bookingSchema.index({ guest: 1 });
bookingSchema.index({ room: 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ checkIn: 1, checkOut: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
