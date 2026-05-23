const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    booking: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Booking'
    },
    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room'
    },
    guest: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Guest'
    },
    roomNumber: {
        type: Number
    },
    amount: {
        type: Number,
        required: [true, 'Amount is required'],
        min: 0
    },
    type: {
        type: String,
        enum: ['room_payment', 'service_order', 'refund', 'deposit', 'checkout_payment', 'penalty', 'extra_charge'],
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded', 'cancelled'],
        default: 'pending'
    },
    method: {
        type: String,
        enum: ['cash', 'card', 'bank_transfer', 'mobile_money', 'online'],
        default: 'cash'
    },
    days: {
        type: Number,
        default: 1
    },
    description: {
        type: String,
        maxlength: 500
    },
    reference: {
        type: String,
        unique: true,
        sparse: true
    },
    processedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

transactionSchema.virtual('time').get(function () {
    return this.createdAt;
});

transactionSchema.index({ booking: 1 });
transactionSchema.index({ room: 1 });
transactionSchema.index({ guest: 1 });
transactionSchema.index({ type: 1 });
transactionSchema.index({ status: 1 });
transactionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
