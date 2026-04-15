const { verifyCitizen } = require('../database/govt-mock');

/**
 * Verification Module
 * Verifies applicant identity against Mock Government Database
 */
async function verifyApplicant(idNumber, applicantName) {
  try {
    const result = await verifyCitizen(idNumber);

    // Optional: cross-check name similarity
    let nameMatch = true;
    if (result.verified && result.citizen_name && applicantName) {
      const govtName = result.citizen_name.toLowerCase();
      const appName = applicantName.toLowerCase();
      // Simple check: at least one word matches
      const govtWords = govtName.split(' ');
      const appWords = appName.split(' ');
      nameMatch = govtWords.some(w => appWords.includes(w));
    }

    return {
      verified: result.verified && nameMatch,
      govt_ref_id: result.govt_ref_id,
      citizen_name: result.citizen_name,
      details: result.details + (result.verified && !nameMatch
        ? ' Warning: Name mismatch detected between application and government records.'
        : '')
    };
  } catch (error) {
    console.error('Verification error:', error);
    return {
      verified: false,
      govt_ref_id: null,
      citizen_name: null,
      details: 'Verification service temporarily unavailable. Please retry.'
    };
  }
}

module.exports = { verifyApplicant };
