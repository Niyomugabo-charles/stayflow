const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    actionType: {
        type: String,
        required: true,
        enum: [
            'login', 'logout', 'register',
            'room_create', 'room_update', 'room_delete', 'room_status_change',
            'booking_create', 'booking_update', 'booking_cancel', 'check_in', 'check_out',
            'guest_create', 'guest_update',
            'order_create', 'order_delivered',
            'transaction_create',
            'session_start', 'session_end',
            'user_suspend', 'user_unsuspend',
            'settings_update', 'emergency',
            'system'
        ]
    },
    description: {
        type: String,
        required: true,
        maxlength: 1000
    },
    entityType: {
        type: String,
        enum: ['user', 'room', 'booking', 'guest', 'order', 'transaction', 'system']
    },
    entityId: {
        type: mongoose.Schema.Types.ObjectId
    },
    roomId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room'
    },
    amount: {
        type: Number,
        default: null
    },
    oldValues: {
        type: mongoose.Schema.Types.Mixed
    },
    newValues: {
        type: mongoose.Schema.Types.Mixed
    },
    ipAddress: String,
    userAgent: String
}, {
    timestamps: true
});

auditLogSchema.virtual('action_type').get(function () {
    return this.actionType;
});

auditLogSchema.virtual('room_id').get(function () {
    return this.roomId;
});

auditLogSchema.virtual('timestamp').get(function () {
    return this.createdAt;
});

auditLogSchema.set('toJSON', { virtuals: true });
auditLogSchema.set('toObject', { virtuals: true });

auditLogSchema.index({ user: 1 });
auditLogSchema.index({ actionType: 1 });
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
