const express = require('express');
const router = express.Router();
const { getConversationHistory, getActiveChats } = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect); // Secure all messaging endpoints

router.get('/contacts/active', getActiveChats);
router.get('/:userId', getConversationHistory);

module.exports = router;
