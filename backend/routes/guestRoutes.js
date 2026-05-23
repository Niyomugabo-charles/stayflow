const express = require('express');
const router = express.Router();
const guestController = require('../controllers/guestController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { guestValidation, idParamValidation } = require('../middleware/validation');

router.get('/', optionalAuth, guestController.getAllGuests);
router.get('/search', optionalAuth, guestController.searchGuests);
router.get('/:id', optionalAuth, idParamValidation, guestController.getGuestById);
router.post('/', optionalAuth, guestValidation, guestController.createGuest);
router.put('/:id', optionalAuth, idParamValidation, guestController.updateGuest);
router.delete('/:id', optionalAuth, idParamValidation, guestController.deleteGuest);

module.exports = router;
