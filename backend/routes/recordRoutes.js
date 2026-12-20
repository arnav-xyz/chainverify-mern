const express = require('express');
const {
  createRecord,
  getAllRecords,
  verifyRecord,
  validateChain,
  tamperRecord,
} = require('../controllers/recordController');

const router = express.Router();

// Certificate ledger record routes
router.post('/records', createRecord);
router.get('/records', getAllRecords);
router.get('/records/verify/:query', verifyRecord);
router.post('/records/:id/tamper', tamperRecord);

// Full ledger integrity validation route
router.get('/chain/validate', validateChain);

module.exports = router;
