const crypto = require('crypto');

// The genesis block (index 0) has no predecessor, so its previousHash is 64 zeros.
const GENESIS_PREVIOUS_HASH = '0'.repeat(64);

/**
 * Validates that a date string is both in YYYY-MM-DD format and represents
 * a real UTC calendar date (e.g. rejects impossible dates like 2026-02-31).
 */
const isValidIssueDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

/**
 * Computes a deterministic SHA-256 hash for a block.
 * Fields are serialized in a fixed canonical key order so hashing
 * always produces the exact same digest for identical block data.
 */
const calculateBlockHash = ({
  index,
  certificateId,
  recipientName,
  issuer,
  courseOrRole,
  issueDate,
  previousHash,
}) => {
  const payload = JSON.stringify({
    index,
    certificateId,
    recipientName,
    issuer,
    courseOrRole,
    issueDate,
    previousHash,
  });

  return crypto.createHash('sha256').update(payload).digest('hex');
};

/**
 * Validates the cryptographic integrity of an ordered array of ledger blocks.
 *
 * Checks performed for every block (sorted by index ascending):
 *  1) block.hash matches the freshly recomputed SHA-256 hash.
 *  2) For index === 0, block.previousHash equals 64 zeros.
 *  3) For index > 0, block.previousHash equals the previous block's hash.
 */
const validateLedger = (blocks) => {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    return {
      valid: true,
      totalBlocks: 0,
      brokenIndex: null,
      reason: null,
    };
  }

  // Sort a shallow copy by index ascending so the caller's array is not mutated.
  const sortedBlocks = [...blocks].sort((a, b) => a.index - b.index);

  for (let i = 0; i < sortedBlocks.length; i += 1) {
    const current = sortedBlocks[i];

    // Check genesis block link rule.
    if (current.index === 0) {
      if (current.previousHash !== GENESIS_PREVIOUS_HASH) {
        return {
          valid: false,
          totalBlocks: sortedBlocks.length,
          brokenIndex: current.index,
          reason: `Genesis block (index 0) has an invalid previousHash; expected 64 zeros.`,
        };
      }
    } else if (i === 0) {
      // Non-zero first block means block 0 is missing from the ledger.
      return {
        valid: false,
        totalBlocks: sortedBlocks.length,
        brokenIndex: current.index,
        reason: `Genesis block (index 0) is missing; first block found is index ${current.index}.`,
      };
    } else {
      // Check link to the immediately preceding block.
      const previous = sortedBlocks[i - 1];
      if (current.previousHash !== previous.hash) {
        return {
          valid: false,
          totalBlocks: sortedBlocks.length,
          brokenIndex: current.index,
          reason: `Chain link broken at block ${current.index}: previousHash does not match hash of block ${previous.index}.`,
        };
      }
    }

    // Recompute hash and verify the block's own data has not been tampered with.
    const recomputedHash = calculateBlockHash({
      index: current.index,
      certificateId: current.certificateId,
      recipientName: current.recipientName,
      issuer: current.issuer,
      courseOrRole: current.courseOrRole,
      issueDate: current.issueDate,
      previousHash: current.previousHash,
    });

    if (current.hash !== recomputedHash) {
      return {
        valid: false,
        totalBlocks: sortedBlocks.length,
        brokenIndex: current.index,
        reason: `Data tampered at block ${current.index}: stored hash does not match recomputed SHA-256 hash.`,
      };
    }
  }

  return {
    valid: true,
    totalBlocks: sortedBlocks.length,
    brokenIndex: null,
    reason: null,
  };
};

module.exports = {
  GENESIS_PREVIOUS_HASH,
  isValidIssueDate,
  calculateBlockHash,
  validateLedger,
};
