const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { roomValidation, idParamValidation } = require('../middleware/validation');

router.get('/', roomController.getAllRooms);
router.get('/available', roomController.getAvailableRooms);
router.get('/stats', roomController.getRoomStats);
router.get('/:id', idParamValidation, roomController.getRoomById);

router.post('/', optionalAuth, roomValidation, roomController.createRoom);
router.put('/:id', optionalAuth, idParamValidation, roomController.updateRoom);
router.delete('/:id', optionalAuth, idParamValidation, roomController.deleteRoom);

module.exports = router;
