const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { bookingValidation, idParamValidation } = require('../middleware/validation');

router.get('/', optionalAuth, bookingController.getAllBookings);
router.get('/:id', optionalAuth, idParamValidation, bookingController.getBookingById);
router.post('/', optionalAuth, bookingValidation, bookingController.createBooking);
router.put('/:id/check-in', optionalAuth, idParamValidation, bookingController.checkIn);
router.put('/:id/check-out', optionalAuth, idParamValidation, bookingController.checkOut);
router.put('/:id/cancel', optionalAuth, idParamValidation, bookingController.cancelBooking);

module.exports = router;
