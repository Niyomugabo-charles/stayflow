const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { orderValidation, idParamValidation } = require('../middleware/validation');

router.get('/', optionalAuth, orderController.getAllOrders);
router.get('/active', orderController.getActiveOrders);
router.post('/', optionalAuth, orderValidation, orderController.createOrder);
router.post('/delivered', optionalAuth, orderController.markDelivered);
router.put('/:id/cancel', optionalAuth, idParamValidation, orderController.cancelOrder);

module.exports = router;
