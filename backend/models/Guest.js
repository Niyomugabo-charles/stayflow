const mongoose = require('mongoose');

const guestSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: [true, 'First name is required'],
        trim: true,
        maxlength: 100
    },
    lastName: {
        type: String,
        required: [true, 'Last name is required'],
        trim: true,
        maxlength: 100
    },
    email: {
        type: String,
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        required: [true, 'Phone number is required'],
        trim: true
    },
    idType: {
        type: String,
        enum: ['passport', 'national_id', 'drivers_license', 'other'],
        default: 'national_id'
    },
    idNumber: {
        type: String,
        trim: true
    },
    nationality: {
        type: String,
        trim: true,
        default: 'Unknown'
    },
    address: {
        street: String,
        city: String,
        state: String,
        country: String,
        zipCode: String
    },
    dateOfBirth: Date,
    gender: {
        type: String,
        enum: ['male', 'female', 'other', 'prefer_not_to_say'],
        default: 'prefer_not_to_say'
    },
    vipStatus: {
        type: Boolean,
        default: false
    },
    notes: {
        type: String,
        maxlength: 1000
    },
    totalStays: {
        type: Number,
        default: 0
    },
    totalSpent: {
        type: Number,
        default: 0
    },
    documents: [{
        type: String
    }],
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

guestSchema.virtual('fullName').get(function () {
    return `${this.firstName} ${this.lastName}`;
});

guestSchema.index({ email: 1 });
guestSchema.index({ phone: 1 });
guestSchema.index({ lastName: 1 });

module.exports = mongoose.model('Guest', guestSchema);
