const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room',
        required: true
    },
    roomNumber: {
        type: Number,
        required: true
    },
    guest: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Guest'
    },
    itemName: {
        type: String,
        required: [true, 'Item name is required'],
        trim: true
    },
    itemCategory: {
        type: String,
        enum: ['food', 'beverage', 'housekeeping', 'maintenance', 'amenity', 'other'],
        default: 'other'
    },
    quantity: {
        type: Number,
        default: 1,
        min: 1
    },
    price: {
        type: Number,
        default: 0,
        min: 0
    },
    totalPrice: {
        type: Number,
        default: 0,
        min: 0
    },
    status: {
        type: String,
        enum: ['pending', 'preparing', 'delivering', 'delivered', 'cancelled'],
        default: 'pending'
    },
    priority: {
        type: String,
        enum: ['low', 'normal', 'high', 'urgent'],
        default: 'normal'
    },
    notes: {
        type: String,
        maxlength: 500
    },
    photoUrl: {
        type: String,
        default: null
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    deliveredAt: Date,
    deliveredBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

orderSchema.virtual('photo_url').get(function () {
    return this.photoUrl;
});

orderSchema.virtual('item_name').get(function () {
    return this.itemName;
});

orderSchema.virtual('room_id').get(function () {
    return this.room;
});

orderSchema.virtual('room_number').get(function () {
    return this.roomNumber;
});

orderSchema.virtual('timestamp').get(function () {
    return this.createdAt;
});

orderSchema.pre('save', function (next) {
    this.totalPrice = this.price * this.quantity;
    next();
});

orderSchema.index({ room: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
