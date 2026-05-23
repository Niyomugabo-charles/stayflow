const { body, param, query, validationResult } = require('express-validator');

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array().map(e => ({ field: e.path, message: e.msg }))
        });
    }
    next();
};

const registerValidation = [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    validate
];

const loginValidation = [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
    validate
];

const roomValidation = [
    body('roomNumber').isInt({ min: 1 }).withMessage('Valid room number is required'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('type').optional().isIn(['standard', 'deluxe', 'suite', 'presidential', 'family']),
    body('capacity').optional().isInt({ min: 1, max: 10 }),
    validate
];

const bookingValidation = [
    body('guest').notEmpty().withMessage('Guest ID is required'),
    body('room').notEmpty().withMessage('Room ID is required'),
    body('checkIn').isISO8601().withMessage('Valid check-in date is required'),
    body('checkOut').isISO8601().withMessage('Valid check-out date is required'),
    validate
];

const guestValidation = [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    validate
];

const orderValidation = [
    body('room').notEmpty().withMessage('Room ID is required'),
    body('roomNumber').isInt({ min: 1 }).withMessage('Room number is required'),
    body('itemName').trim().notEmpty().withMessage('Item name is required'),
    validate
];

const idParamValidation = [
    param('id').isMongoId().withMessage('Invalid ID format'),
    validate
];

module.exports = {
    validate,
    registerValidation,
    loginValidation,
    roomValidation,
    bookingValidation,
    guestValidation,
    orderValidation,
    idParamValidation
};
