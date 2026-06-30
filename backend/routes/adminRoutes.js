const express = require('express');
const router = express.Router();
const {
  getSystemMetrics,
  getPendingTherapists,
  verifyTherapist,
  getAllUsers,
  toggleUserVerify
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);
router.use(authorize('admin')); // Restrict all endpoints to admins only

router.get('/metrics', getSystemMetrics);
router.get('/therapists/pending', getPendingTherapists);
router.put('/therapists/:id/verify', verifyTherapist);
router.get('/users', getAllUsers);
router.put('/users/:id/toggle-verify', toggleUserVerify);

module.exports = router;
