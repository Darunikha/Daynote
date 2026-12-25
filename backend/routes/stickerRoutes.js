const express = require('express');
const { listStickers, createSticker, deleteSticker } = require('../controllers/stickerController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.use(protect);
router.get('/', listStickers);
router.post('/', upload.single('image'), createSticker);
router.delete('/:id', deleteSticker);

module.exports = router;
