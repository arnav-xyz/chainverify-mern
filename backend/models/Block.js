const mongoose = require('mongoose');

/**
 * Mongoose schema representing a single tamper-evident certificate block
 * in the ChainVerify ledger.
 */
const blockSchema = new mongoose.Schema({
  index: {
    type: Number,
    required: [true, 'Block index is required.'],
    unique: true,
    min: [0, 'Block index cannot be negative.'],
  },
  certificateId: {
    type: String,
    required: [true, 'Certificate ID is required.'],
    unique: true,
    trim: true,
  },
  recipientName: {
    type: String,
    required: [true, 'Recipient name is required.'],
    trim: true,
  },
  issuer: {
    type: String,
    required: [true, 'Issuer is required.'],
    trim: true,
  },
  courseOrRole: {
    type: String,
    required: [true, 'Course or role is required.'],
    trim: true,
  },
  issueDate: {
    type: String,
    required: [true, 'Issue date is required.'],
    trim: true,
    match: [/^\d{4}-\d{2}-\d{2}$/, 'Issue date must be in YYYY-MM-DD format.'],
  },
  previousHash: {
    type: String,
    required: [true, 'Previous hash is required.'],
  },
  hash: {
    type: String,
    required: [true, 'Block hash is required.'],
    unique: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Block', blockSchema);
