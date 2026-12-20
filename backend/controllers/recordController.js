const mongoose = require('mongoose');
const Block = require('../models/Block');
const {
  GENESIS_PREVIOUS_HASH,
  isValidIssueDate,
  calculateBlockHash,
  validateLedger,
} = require('../utils/chain');

// Helper to safely escape special regex characters in user search queries.
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Helper to validate a non-empty string field.
const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

/**
 * POST /api/records
 * Creates a new tamper-evident certificate block linked to the end of the chain.
 */
const createRecord = async (req, res, next) => {
  try {
    const { recipientName, issuer, courseOrRole, issueDate } = req.body;

    // Validate required fields are non-empty strings.
    const missingFields = [];
    if (!isNonEmptyString(recipientName)) missingFields.push('recipientName');
    if (!isNonEmptyString(issuer)) missingFields.push('issuer');
    if (!isNonEmptyString(courseOrRole)) missingFields.push('courseOrRole');
    if (!isNonEmptyString(issueDate)) missingFields.push('issueDate');

    if (missingFields.length > 0) {
      return res.status(400).json({
        error: `Missing or empty required fields: ${missingFields.join(', ')}.`,
      });
    }

    const trimmedIssueDate = issueDate.trim();
    if (!isValidIssueDate(trimmedIssueDate)) {
      return res.status(400).json({
        error: 'issueDate must be a valid calendar date in ISO format YYYY-MM-DD.',
      });
    }

    // Fetch the most recent block to determine the next index and previousHash.
    const lastBlock = await Block.findOne().sort({ index: -1 }).lean();

    const index = lastBlock ? lastBlock.index + 1 : 0;
    const previousHash = lastBlock ? lastBlock.hash : GENESIS_PREVIOUS_HASH;

    // Auto-generate sequential certificateId (e.g., CERT-2026-0001).
    const year = new Date().getFullYear();
    const sequence = String(index + 1).padStart(4, '0');
    const certificateId = `CERT-${year}-${sequence}`;

    const cleanRecipientName = recipientName.trim();
    const cleanIssuer = issuer.trim();
    const cleanCourseOrRole = courseOrRole.trim();

    const hash = calculateBlockHash({
      index,
      certificateId,
      recipientName: cleanRecipientName,
      issuer: cleanIssuer,
      courseOrRole: cleanCourseOrRole,
      issueDate: trimmedIssueDate,
      previousHash,
    });

    const newBlock = await Block.create({
      index,
      certificateId,
      recipientName: cleanRecipientName,
      issuer: cleanIssuer,
      courseOrRole: cleanCourseOrRole,
      issueDate: trimmedIssueDate,
      previousHash,
      hash,
    });

    return res.status(201).json(newBlock);
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/records
 * Returns all blocks in the ledger sorted by index ascending.
 */
const getAllRecords = async (req, res, next) => {
  try {
    const records = await Block.find().sort({ index: 1 }).lean();
    return res.status(200).json(records);
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/records/verify/:query
 * Looks up a block by certificateId (case-insensitive) OR exact hash.
 * Also validates the chain from block 0 up to and including the matched block.
 */
const verifyRecord = async (req, res, next) => {
  try {
    const query = (req.params.query || '').trim();

    if (!query) {
      return res.status(400).json({ error: 'Verification query cannot be empty.' });
    }

    const certificateIdRegex = new RegExp(`^${escapeRegex(query)}$`, 'i');

    const record = await Block.findOne({
      $or: [{ certificateId: certificateIdRegex }, { hash: query }],
    }).lean();

    if (!record) {
      return res.status(404).json({
        found: false,
        message: 'No certificate record found matching that ID or hash.',
      });
    }

    // Validate chain integrity up to and including the matched block.
    const chainUpToRecord = await Block.find({ index: { $lte: record.index } })
      .sort({ index: 1 })
      .lean();

    const validation = validateLedger(chainUpToRecord);

    return res.status(200).json({
      found: true,
      record,
      chainIntact: validation.valid,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/chain/validate
 * Validates the entire ledger and returns the integrity status.
 */
const validateChain = async (req, res, next) => {
  try {
    const blocks = await Block.find().sort({ index: 1 }).lean();
    const status = validateLedger(blocks);
    return res.status(200).json(status);
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/records/:id/tamper
 * Demo endpoint: modifies recipientName and/or courseOrRole directly in MongoDB
 * WITHOUT recalculating hash or subsequent previousHash links.
 * This lets you demonstrate tamper detection via GET /api/chain/validate.
 */
const tamperRecord = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { recipientName, courseOrRole } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid record ID format.' });
    }

    const updates = {};
    if (isNonEmptyString(recipientName)) {
      updates.recipientName = recipientName.trim();
    }
    if (isNonEmptyString(courseOrRole)) {
      updates.courseOrRole = courseOrRole.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        error: 'Provide a non-empty recipientName and/or courseOrRole to simulate tampering.',
      });
    }

    // Directly update the document fields without touching hash or previousHash.
    const tamperedBlock = await Block.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!tamperedBlock) {
      return res.status(404).json({ error: 'Record not found.' });
    }

    return res.status(200).json({
      message: 'Record modified without recalculating hash (simulated tamper).',
      record: tamperedBlock,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createRecord,
  getAllRecords,
  verifyRecord,
  validateChain,
  tamperRecord,
};
