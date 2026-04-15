// Mock Government Database
// Simulates an external government citizen verification system

const GOVT_CITIZENS = {
  'AADH001122': { name: 'Rajesh Kumar', dob: '1985-03-15', city: 'Mumbai', verified: true },
  'AADH003344': { name: 'Priya Sharma', dob: '1990-07-22', city: 'Delhi', verified: true },
  'AADH005566': { name: 'Amit Patel', dob: '1978-11-08', city: 'Ahmedabad', verified: true },
  'AADH007788': { name: 'Sunita Reddy', dob: '1995-01-30', city: 'Hyderabad', verified: true },
  'AADH009900': { name: 'Vikram Singh', dob: '1982-06-17', city: 'Jaipur', verified: true },
  'PAN00112233': { name: 'Ananya Iyer', dob: '1993-09-05', city: 'Chennai', verified: true },
  'PAN00445566': { name: 'Ravi Menon', dob: '1987-04-12', city: 'Kochi', verified: true },
  'PAN00778899': { name: 'Deepa Nair', dob: '1991-12-28', city: 'Bangalore', verified: true },
  'AADH112233': { name: 'Sanjay Verma', dob: '1975-08-19', city: 'Lucknow', verified: true },
  'AADH445566': { name: 'Kavitha Rao', dob: '1988-02-14', city: 'Pune', verified: true },
  'AADH778899': { name: 'Manoj Gupta', dob: '1983-10-03', city: 'Kolkata', verified: true },
  'PAN11223344': { name: 'Rekha Pillai', dob: '1996-05-21', city: 'Trivandrum', verified: true },
  'AADH000001': { name: 'Test User One', dob: '1990-01-01', city: 'Test City', verified: true },
  'AADH000002': { name: 'Test User Two', dob: '1985-06-15', city: 'Test Town', verified: true },
  // Blacklisted / unverified IDs
  'FAKE000001': { name: 'Unknown', dob: null, city: null, verified: false },
  'FAKE000002': { name: 'Unknown', dob: null, city: null, verified: false },
};

/**
 * Verify a citizen by their government ID number
 * Simulates a real API call with a delay
 */
async function verifyCitizen(idNumber) {
  // Simulate API latency (500ms - 1500ms)
  await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));

  const normalized = idNumber.toUpperCase().trim();
  const citizen = GOVT_CITIZENS[normalized];

  if (citizen && citizen.verified) {
    const refId = 'GREF' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 1000);
    return {
      verified: true,
      govt_ref_id: refId,
      citizen_name: citizen.name,
      city: citizen.city,
      details: `Identity verified successfully. Citizen record found in government database. Reference: ${refId}`
    };
  } else {
    return {
      verified: false,
      govt_ref_id: null,
      citizen_name: null,
      city: null,
      details: 'Identity could not be verified. No matching citizen record found in government database.'
    };
  }
}

/**
 * Get list of valid test IDs for demo purposes
 */
function getTestIds() {
  return Object.keys(GOVT_CITIZENS)
    .filter(k => GOVT_CITIZENS[k].verified)
    .slice(0, 5);
}

module.exports = { verifyCitizen, getTestIds };
