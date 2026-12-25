const express = require('express');
const { listLayouts, createLayout, deleteLayout } = require('../controllers/layoutController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', listLayouts);
router.post('/', createLayout);
router.delete('/:id', deleteLayout);

module.exports = router;
