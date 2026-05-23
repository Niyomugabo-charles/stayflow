const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
    roomNumber: {
        type: Number,
        required: [true, 'Room number is required'],
        unique: true
    },
    floor: {
        type: Number,
        default: 1
    },
    type: {
        type: String,
        enum: ['standard', 'deluxe', 'suite', 'presidential', 'family'],
        default: 'standard'
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: [0, 'Price cannot be negative']
    },
    status: {
        type: Number,
        enum: [0, 1, 2, 3],
        default: 1
        // 0 = offline, 1 = available, 2 = occupied, 3 = cleaning
    },
    isOnline: {
        type: Boolean,
        default: true
    },
    capacity: {
        type: Number,
        default: 2,
        min: 1,
        max: 10
    },
    amenities: [{
        type: String,
        enum: ['wifi', 'tv', 'minibar', 'safe', 'balcony', 'jacuzzi', 'ocean_view', 'room_service', 'air_conditioning', 'heating']
    }],
    description: {
        type: String,
        maxlength: 1000
    },
    images: [{
        type: String
    }],
    cleaningEndTime: {
        type: Date,
        default: null
    },
    currentGuest: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Guest',
        default: null
    },
    currentBooking: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Booking',
        default: null
    },
    lastCleaned: {
        type: Date,
        default: null
    },
    notes: {
        type: String,
        maxlength: 500
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

roomSchema.virtual('statusText').get(function () {
    const statusMap = { 0: 'OFFLINE', 1: 'AVAILABLE', 2: 'OCCUPIED', 3: 'CLEANING' };
    return statusMap[this.status] || 'UNKNOWN';
});

roomSchema.virtual('is_online').get(function () {
    return this.isOnline ? 1 : 0;
});

roomSchema.index({ status: 1 });
roomSchema.index({ type: 1 });
roomSchema.index({ price: 1 });

module.exports = mongoose.model('Room', roomSchema);
