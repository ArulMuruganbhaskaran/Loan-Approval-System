const express = require('express');
const router = express.Router();

// Mock conversational agent logic
const generateResponse = (message) => {
  const m = message.toLowerCase();

  // 1. Eligibility
  if (m.includes('eligible') || m.includes('eligibl')) {
    return "Your loan eligibility depends on income, credit score, age, and existing loans. Please fill out the application form to get exact results.";
  }

  // 2. EMI Calculation
  if (m.includes('emi') || m.includes('calculation')) {
    return "EMI is calculated based on loan amount, interest rate, and tenure. Please enter your loan details in the EMI calculator section.";
  }

  // 3. Loan Status
  if (m.includes('status') || m.includes('application')) {
    return "You can check your loan status in the dashboard under 'Loan Status'.";
  }

  // 4. Required Documents
  if (m.includes('document') || m.includes('docs') || m.includes('needed')) {
    return "You need Aadhaar card, PAN card, income proof, and bank statements for loan verification.";
  }

  // 5. Interest Rate
  if (m.includes('interest rate') || m.includes('loan interest') || m.includes('rate of interest')) {
    return "Interest rate depends on your credit profile and loan type. It is calculated during loan processing.";
  }

  // 6. Processing Time
  if (m.includes('processing time') || m.includes('how long') || m.includes('loan time') || m.includes('approval time')) {
    return "Loan processing usually takes 1–3 working days after verification.";
  }

  // 7. Profile Update
  if (m.includes('update profile') || m.includes('change details') || m.includes('edit info')) {
    return "You can update your profile details from the dashboard settings section.";
  }

  // 8. Rejection Reason
  if (m.includes('why rejected') || m.includes('loan rejected') || m.includes('rejection reason') || m.includes('rejection details')) {
    return "Loan may be rejected due to low credit score, insufficient income, or verification failure.";
  }

  // 9. Reapply Loan
  if (m.includes('reapply') || m.includes('apply again') || m.includes('can i reapply')) {
    return "Yes, you can reapply after improving your eligibility criteria.";
  }

  // 10. Contact Admin
  if (m.includes('contact admin') || m.includes('help') || m.includes('support')) {
    return "For further assistance, please contact admin through the support section.";
  }

  // 11. Verification Status
  if (m.includes('verification status') || m.includes('document verification') || m.includes('is my verification done')) {
    return "Verification status will be updated in your dashboard once completed.";
  }

  // General fallbacks
  if (m.includes('hello') || m.includes('hi ')) {
    return "Hello! I'm LoanBot. How can I assist you with your loan application today?";
  }

  // 12. Default Response
  return "Sorry, I didn’t understand. Please ask about eligibility, EMI, loan status, or documents.";
};

router.post('/', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, reply: "I didn't catch that." });
    }

    // Simulate slight delay for "typing" effect
    await new Promise(r => setTimeout(r, 600 + Math.random() * 500));

    const reply = generateResponse(message);
    res.json({ success: true, reply });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ success: false, reply: "I'm having trouble connecting right now." });
  }
});

module.exports = router;
