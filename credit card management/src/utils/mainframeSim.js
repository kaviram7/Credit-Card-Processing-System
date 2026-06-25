// Mainframe simulation engine for Credit Card Processing System
// Handles mock DB2 tables, CICS transaction management, and COBOL execution traces.

import { checkLuhn } from './luhn';

const DEFAULT_CUSTOMERS = [
  { CUST_ID: "CUST000001", Name: "Alice Smith", CARD_NUM: "4111111111111111", CREDIT_LIMIT: 10000.00, BALANCE: 1250.00, CUST_STATUS: "ACTIVE" },
  { CUST_ID: "CUST000002", Name: "Bob Jones", CARD_NUM: "5555555555555555", CREDIT_LIMIT: 5000.00, BALANCE: 0.00, CUST_STATUS: "ACTIVE" },
  { CUST_ID: "CUST000003", Name: "Charlie Brown", CARD_NUM: "4000000000000002", CREDIT_LIMIT: 3000.00, BALANCE: 500.00, CUST_STATUS: "ACTIVE" },
  { CUST_ID: "CUST000004", Name: "David Davis", CARD_NUM: "4222222222222220", CREDIT_LIMIT: 5000.00, BALANCE: 4950.00, CUST_STATUS: "ACTIVE" },
  { CUST_ID: "CUST000005", Name: "Eva Green", CARD_NUM: "4555555555555555", CREDIT_LIMIT: 8000.00, BALANCE: 1500.00, CUST_STATUS: "SUSPENDED" }
];

const DEFAULT_CARDS = [
  { CARD_NUM: "4111111111111111", CVV_CODE: "123", EXP_DATE: "1228", CARD_STATUS: "ACTIVE" },
  { CARD_NUM: "5555555555555555", CVV_CODE: "456", EXP_DATE: "0629", CARD_STATUS: "ACTIVE" },
  { CARD_NUM: "4000000000000002", CVV_CODE: "789", EXP_DATE: "0327", CARD_STATUS: "BLOCKED" },
  { CARD_NUM: "4222222222222220", CVV_CODE: "111", EXP_DATE: "0927", CARD_STATUS: "ACTIVE" },
  { CARD_NUM: "4555555555555555", CVV_CODE: "222", EXP_DATE: "0428", CARD_STATUS: "ACTIVE" }
];

const DEFAULT_TRANSACTIONS = [
  { TX_ID: 100001, CARD_NUM: "4111111111111111", TX_TIME: new Date(Date.now() - 3600000 * 2).toISOString(), AMOUNT: 250.00, TX_LOCATION: "NEW YORK", TX_STATUS: "APPROVED", REASON: "TRANSACTION APPROVED" },
  { TX_ID: 100002, CARD_NUM: "4111111111111111", TX_TIME: new Date(Date.now() - 3600000).toISOString(), AMOUNT: 1000.00, TX_LOCATION: "NEW YORK", TX_STATUS: "APPROVED", REASON: "TRANSACTION APPROVED" },
  { TX_ID: 100003, CARD_NUM: "4000000000000002", TX_TIME: new Date(Date.now() - 3600000 * 3).toISOString(), AMOUNT: 120.00, TX_LOCATION: "CHICAGO", TX_STATUS: "APPROVED", REASON: "TRANSACTION APPROVED" },
  { TX_ID: 100004, CARD_NUM: "4222222222222220", TX_TIME: new Date(Date.now() - 3600000 * 5).toISOString(), AMOUNT: 1500.00, TX_LOCATION: "BOSTON", TX_STATUS: "APPROVED", REASON: "TRANSACTION APPROVED" }
];

export function getDbState() {
  const customers = localStorage.getItem('db_customers');
  const cards = localStorage.getItem('db_cards');
  const transactions = localStorage.getItem('db_transactions');
  const fraudRules = localStorage.getItem('db_fraud_rules');

  if (!customers || !cards || !transactions || !fraudRules) {
    initDb();
    return getDbState();
  }

  return {
    customers: JSON.parse(customers),
    cards: JSON.parse(cards),
    transactions: JSON.parse(transactions),
    fraudRules: JSON.parse(fraudRules)
  };
}

export function initDb(force = false) {
  if (force || !localStorage.getItem('db_customers')) {
    localStorage.setItem('db_customers', JSON.stringify(DEFAULT_CUSTOMERS));
    localStorage.setItem('db_cards', JSON.stringify(DEFAULT_CARDS));
    localStorage.setItem('db_transactions', JSON.stringify(DEFAULT_TRANSACTIONS));
    localStorage.setItem('db_fraud_rules', JSON.stringify({
      singleAmountLimit: 5000,
      velocityLimit: 3, // max transactions in 10 mins
      locationCheck: true
    }));
  }
}

export function updateDbState(state) {
  localStorage.setItem('db_customers', JSON.stringify(state.customers));
  localStorage.setItem('db_cards', JSON.stringify(state.cards));
  localStorage.setItem('db_transactions', JSON.stringify(state.transactions));
  localStorage.setItem('db_fraud_rules', JSON.stringify(state.fraudRules));
}

// Simulated real-time execution trace
export function simulateCardValidation(cardNum, expMonth, expYear, cvv) {
  const db = getDbState();
  const trace = [];
  const highlightedLines = { "ccvald.cbl": [], "mapvald.bms": [], "db2schema.sql": [] };
  
  trace.push({ type: 'cics', message: "CICS TRANSACTION 'VALD' INITIALIZED" });
  trace.push({ type: 'cics', message: "EXEC CICS RECEIVE MAP('VALDMAP') MAPSET('CCSET') INTO(VALD-MAP-RECORD)" });
  highlightedLines["mapvald.bms"].push(4, 5, 8, 9, 11, 12, 14, 15, 17, 18);
  highlightedLines["ccvald.cbl"].push(40, 41, 42, 43);

  trace.push({ type: 'cobol', message: "CCVALD: INITIALIZING LUHN CHECK VARIABLES" });
  highlightedLines["ccvald.cbl"].push(45, 46);

  // 1. Luhn Check
  const luhnOk = checkLuhn(cardNum);
  trace.push({ type: 'cobol', message: `CCVALD: RUNNING 1000-LUHN-CHECK ON CARD: ${cardNum}` });
  highlightedLines["ccvald.cbl"].push(48, 72, 73, 74, 75);

  // Simulate loop steps
  trace.push({ type: 'cobol', message: "CCVALD: LUHN LOOP PROCESSING DIGITS RIGHT-TO-LEFT" });
  highlightedLines["ccvald.cbl"].push(76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88);

  trace.push({ type: 'cobol', message: `CCVALD: LUHN CHECKSUM REM = ${luhnOk ? 0 : 7} (RESULT: ${luhnOk ? 'PASS' : 'FAIL'})` });
  highlightedLines["ccvald.cbl"].push(90);

  if (!luhnOk) {
    trace.push({ type: 'cobol', message: "CCVALD: CARD VALIDATION DECLINED (LUHN ALGORITHM CHECK FAILED)" });
    highlightedLines["ccvald.cbl"].push(50, 51, 52, 53);
    trace.push({ type: 'cics', message: "EXEC CICS SEND MAP('VALDMAP') MAPSET('CCSET') FROM(VALD-MAP-RECORD)" });
    highlightedLines["ccvald.cbl"].push(116, 117, 118, 119);
    trace.push({ type: 'cics', message: "EXEC CICS RETURN - TRANSACTION TERMINATED" });
    highlightedLines["ccvald.cbl"].push(121);
    
    return {
      result: "DECLINED",
      message: "INVALID CARD NUMBER (LUHN FAIL)",
      trace,
      highlightedLines
    };
  }

  // 2. DB2 Query
  trace.push({ type: 'db2', message: `EXEC SQL SELECT CARD_NUM, CARD_STATUS, EXP_DATE, CVV_CODE FROM CARD_TABLE WHERE CARD_NUM = '${cardNum}'` });
  highlightedLines["ccvald.cbl"].push(56, 57, 58, 59, 60, 61);
  highlightedLines["db2schema.sql"].push(12, 13, 14, 15, 16, 17, 18);

  const cardRecord = db.cards.find(c => c.CARD_NUM === cardNum);

  if (!cardRecord) {
    trace.push({ type: 'db2', message: "DB2 SQLCODE = 100 (ROW NOT FOUND)" });
    trace.push({ type: 'cobol', message: "CCVALD: EVALUATING SQLCODE = 100" });
    highlightedLines["ccvald.cbl"].push(63, 67, 68, 69);
    
    trace.push({ type: 'cics', message: "EXEC CICS SEND MAP('VALDMAP') FROM(VALD-MAP-RECORD)" });
    trace.push({ type: 'cics', message: "EXEC CICS RETURN" });
    highlightedLines["ccvald.cbl"].push(116, 121);

    return {
      result: "DECLINED",
      message: "CARD NOT FOUND IN DATABASE",
      trace,
      highlightedLines
    };
  }

  trace.push({ type: 'db2', message: "DB2 SQLCODE = 0 (SUCCESS - CARD FOUND)" });
  trace.push({ type: 'cobol', message: "CCVALD: EVALUATING SQLCODE = 0 -> PERFORM 2000-VERIFY-DETAILS" });
  highlightedLines["ccvald.cbl"].push(63, 64, 65, 93);

  // Verify status
  trace.push({ type: 'cobol', message: `CCVALD: CHECKING CARD_STATUS: ${cardRecord.CARD_STATUS}` });
  highlightedLines["ccvald.cbl"].push(94);
  if (cardRecord.CARD_STATUS === "BLOCKED" || cardRecord.CARD_STATUS === "INACTIVE") {
    trace.push({ type: 'cobol', message: `CCVALD: DECLINED - CARD IS ${cardRecord.CARD_STATUS}` });
    highlightedLines["ccvald.cbl"].push(95, 96, 97);
    
    trace.push({ type: 'cics', message: "EXEC CICS SEND MAP('VALDMAP')" });
    trace.push({ type: 'cics', message: "EXEC CICS RETURN" });
    highlightedLines["ccvald.cbl"].push(116, 121);

    return {
      result: "DECLINED",
      message: `CARD IS ${cardRecord.CARD_STATUS}`,
      trace,
      highlightedLines
    };
  }

  // Verify expiry
  const formattedExpInput = expMonth.padStart(2, '0') + expYear.slice(-2);
  trace.push({ type: 'cobol', message: `CCVALD: COMPARING EXPIRATION DATE INPUT: ${formattedExpInput} WITH DATABASE: ${cardRecord.EXP_DATE}` });
  highlightedLines["ccvald.cbl"].push(100, 101);
  if (formattedExpInput !== cardRecord.EXP_DATE) {
    trace.push({ type: 'cobol', message: "CCVALD: DECLINED - EXPIRATION DATE MISMATCH" });
    highlightedLines["ccvald.cbl"].push(102, 103, 104);
    
    trace.push({ type: 'cics', message: "EXEC CICS SEND MAP('VALDMAP')" });
    trace.push({ type: 'cics', message: "EXEC CICS RETURN" });
    highlightedLines["ccvald.cbl"].push(116, 121);

    return {
      result: "DECLINED",
      message: "EXPIRATION DATE MISMATCH",
      trace,
      highlightedLines
    };
  }

  // Verify CVV
  trace.push({ type: 'cobol', message: `CCVALD: COMPARING CVV INPUT: *** WITH DATABASE CVV` });
  highlightedLines["ccvald.cbl"].push(107);
  if (cvv !== cardRecord.CVV_CODE) {
    trace.push({ type: 'cobol', message: "CCVALD: DECLINED - CVV SECURITY VERIFICATION FAILED" });
    highlightedLines["ccvald.cbl"].push(108, 109, 110);
    
    trace.push({ type: 'cics', message: "EXEC CICS SEND MAP('VALDMAP')" });
    trace.push({ type: 'cics', message: "EXEC CICS RETURN" });
    highlightedLines["ccvald.cbl"].push(116, 121);

    return {
      result: "DECLINED",
      message: "CVV VERIFICATION FAILED",
      trace,
      highlightedLines
    };
  }

  // Approved
  trace.push({ type: 'cobol', message: "CCVALD: CARD VALIDATION SUCCESSFUL" });
  highlightedLines["ccvald.cbl"].push(113, 114);

  trace.push({ type: 'cics', message: "EXEC CICS SEND MAP('VALDMAP') MAPSET('CCSET') FROM(VALD-MAP-RECORD)" });
  trace.push({ type: 'cics', message: "EXEC CICS RETURN" });
  highlightedLines["ccvald.cbl"].push(116, 117, 118, 119, 121);
  highlightedLines["mapvald.bms"].push(20, 21, 23, 24);

  return {
    result: "APPROVED",
    message: "CARD VALIDATION SUCCESSFUL",
    trace,
    highlightedLines
  };
}

export function simulateTransactionAuthorization(cardNum, amountStr, location, merchant) {
  const db = getDbState();
  const trace = [];
  const highlightedLines = { "ccauth.cbl": [], "ccfrad.cbl": [], "mapauth.bms": [], "db2schema.sql": [] };
  const amount = parseFloat(amountStr);

  trace.push({ type: 'cics', message: "CICS TRANSACTION 'AUTH' INITIALIZED" });
  trace.push({ type: 'cics', message: "EXEC CICS RECEIVE MAP('AUTHMAP') MAPSET('CCSET') INTO(AUTH-MAP-RECORD)" });
  highlightedLines["mapauth.bms"].push(4, 5, 8, 9, 11, 12, 14, 15, 17, 18);
  highlightedLines["ccauth.cbl"].push(38, 39, 40, 41);

  // 1. LINK CCFRAD (Fraud Check)
  trace.push({ type: 'cics', message: "EXEC CICS LINK PROGRAM('CCFRAD') COMMAREA(FRAUD-COMMAREA)" });
  highlightedLines["ccauth.cbl"].push(46, 47, 48, 49, 50, 51);
  highlightedLines["ccfrad.cbl"].push(24, 25, 26, 27, 28, 29, 30, 31);

  trace.push({ type: 'cobol', message: "CCFRAD: PROGRAM INITIALIZED" });
  highlightedLines["ccfrad.cbl"].push(32, 33, 34, 35);

  let riskScore = 0;
  let fraudReason = "";
  let fraudStatus = "SAFE";

  // FRAUD RULE 1: High Single Amount
  trace.push({ type: 'cobol', message: `CCFRAD: EVALUATING RULE 1 (AMOUNT CHK) -> AMT: $${amount.toFixed(2)}, LIMIT: $${db.fraudRules.singleAmountLimit.toFixed(2)}` });
  highlightedLines["ccfrad.cbl"].push(37);
  if (amount > db.fraudRules.singleAmountLimit) {
    riskScore += 40;
    fraudReason = "HIGH SINGLE TRANSACTION AMT";
    trace.push({ type: 'cobol', message: "CCFRAD: RULE 1 TRIGGERED. RISK SCORE +40" });
    highlightedLines["ccfrad.cbl"].push(38, 39);
  }

  // FRAUD RULE 2: Velocity Check (last 10 minutes)
  trace.push({ type: 'db2', message: `EXEC SQL SELECT COUNT(*) INTO :TX-COUNT-10M FROM TRANSACTION_TABLE WHERE CARD_NUM = '${cardNum}' AND TX_TIME within last 10 minutes` });
  highlightedLines["ccfrad.cbl"].push(42, 43, 44, 45, 46, 47);
  highlightedLines["db2schema.sql"].push(20, 21, 22, 23, 24, 25, 26, 27, 28);

  const tenMinsAgo = new Date(Date.now() - 10 * 60000);
  const recentTxs = db.transactions.filter(t => t.CARD_NUM === cardNum && new Date(t.TX_TIME) > tenMinsAgo);
  const txCount = recentTxs.length;

  trace.push({ type: 'db2', message: `DB2 SQLCODE = 0, SELECT COUNT(*) RESULT: ${txCount}` });
  trace.push({ type: 'cobol', message: `CCFRAD: EVALUATING RULE 2 (VELOCITY CHK) -> COUNT: ${txCount}, LIMIT: ${db.fraudRules.velocityLimit}` });
  highlightedLines["ccfrad.cbl"].push(49);
  
  if (txCount >= db.fraudRules.velocityLimit) {
    riskScore += 50;
    fraudReason = "VELOCITY TRIGGER EXCEEDED";
    trace.push({ type: 'cobol', message: "CCFRAD: RULE 2 TRIGGERED (VELOCITY EXCEEDED). RISK SCORE +50" });
    highlightedLines["ccfrad.cbl"].push(50, 51);
  }

  // FRAUD RULE 3: Location Variance Check (Impossible Travel Shift)
  trace.push({ type: 'db2', message: `EXEC SQL SELECT TOP 1 TX_LOCATION, TX_TIME INTO :LAST-TX-LOC, :LAST-TX-TIME FROM TRANSACTION_TABLE WHERE CARD_NUM = '${cardNum}' AND TX_STATUS = 'APPROVED' ORDER BY TX_TIME DESC` });
  highlightedLines["ccfrad.cbl"].push(55, 56, 57, 58, 59, 60, 61);

  const approvedTxs = db.transactions
    .filter(t => t.CARD_NUM === cardNum && t.TX_STATUS === "APPROVED")
    .sort((a, b) => new Date(b.TX_TIME) - new Date(a.TX_TIME));

  const lastTx = approvedTxs[0];

  if (db.fraudRules.locationCheck && lastTx) {
    trace.push({ type: 'db2', message: `DB2 SQLCODE = 0, PREVIOUS TX LOCATION: '${lastTx.TX_LOCATION}', CURRENT: '${location}'` });
    highlightedLines["ccfrad.cbl"].push(63);
    
    if (lastTx.TX_LOCATION !== location) {
      riskScore += 35;
      if (!fraudReason) fraudReason = "LOCATION VELOCITY SHIFT";
      trace.push({ type: 'cobol', message: `CCFRAD: RULE 3 TRIGGERED (LOCATION SHIFT DETECTED). RISK SCORE +35` });
      highlightedLines["ccfrad.cbl"].push(65, 66, 67, 68);
    }
  } else {
    trace.push({ type: 'db2', message: lastTx ? "DB2 SQLCODE = 0, LOCATION CHECK SKIPPED (DISABLED)" : "DB2 SQLCODE = 100, NO PREVIOUS TRANSACTIONS" });
  }

  // Score evaluation
  trace.push({ type: 'cobol', message: `CCFRAD: EVALUATING FINAL RISK SCORE: ${riskScore}` });
  highlightedLines["ccfrad.cbl"].push(72);
  
  if (riskScore >= 60) {
    fraudStatus = "FRAUD";
    highlightedLines["ccfrad.cbl"].push(73);
  } else if (riskScore >= 30) {
    fraudStatus = "SUSPICIOUS";
    highlightedLines["ccfrad.cbl"].push(75, 76);
  }
  trace.push({ type: 'cobol', message: `CCFRAD: RETURNED STATUS: ${fraudStatus}` });
  trace.push({ type: 'cics', message: "EXEC CICS RETURN - LINK TRANSITION COMPLETED" });
  highlightedLines["ccfrad.cbl"].push(80);

  // Return to CCAUTH
  trace.push({ type: 'cobol', message: `CCAUTH: EVALUATING FRAUD STATUS RETURNED FROM LINK: ${fraudStatus}` });
  highlightedLines["ccauth.cbl"].push(53);

  if (fraudStatus === "FRAUD") {
    trace.push({ type: 'cobol', message: "CCAUTH: TRANSACTION DECLINED (SUSPECTED FRAUD ALERT)" });
    highlightedLines["ccauth.cbl"].push(54, 55, 56, 57, 58, 59);

    // DB2 Log Decline
    trace.push({ type: 'db2', message: `EXEC SQL INSERT INTO TRANSACTION_TABLE (CARD_NUM, AMOUNT, TX_LOCATION, TX_STATUS, REASON) VALUES ('${cardNum}', ${amount}, '${location}', 'DECLINED', 'DECLINED: FRAUD SUSPECTED')` });
    highlightedLines["ccauth.cbl"].push(103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114);
    
    // Add to mock transactions
    const newTxId = 100000 + db.transactions.length + 1;
    const newTx = { TX_ID: newTxId, CARD_NUM: cardNum, TX_TIME: new Date().toISOString(), AMOUNT: amount, TX_LOCATION: location, TX_STATUS: "DECLINED", REASON: "DECLINED: FRAUD SUSPECTED" };
    db.transactions.push(newTx);
    updateDbState(db);
    trace.push({ type: 'db2', message: `DB2 SQLCODE = 0 (INSERT SUCCESS, TX_ID = ${newTxId})` });

    trace.push({ type: 'cics', message: "EXEC CICS SEND MAP('AUTHMAP') FROM(AUTH-MAP-RECORD)" });
    trace.push({ type: 'cics', message: "EXEC CICS RETURN" });
    highlightedLines["ccauth.cbl"].push(117, 121);

    return {
      result: "DECLINED",
      authCode: "000000",
      message: "DECLINED: FRAUD SUSPECTED",
      fraudRisk: riskScore,
      fraudStatus,
      trace,
      highlightedLines
    };
  }

  // 2. DB2 Account lookup
  trace.push({ type: 'db2', message: `EXEC SQL SELECT CUST_ID, CREDIT_LIMIT, BALANCE, CUST_STATUS FROM CUSTOMER_TABLE WHERE CARD_NUM = '${cardNum}'` });
  highlightedLines["ccauth.cbl"].push(62, 63, 64, 65, 66);
  highlightedLines["db2schema.sql"].push(4, 5, 6, 7, 8, 9, 10);

  const customerRecord = db.customers.find(c => c.CARD_NUM === cardNum);

  if (!customerRecord) {
    trace.push({ type: 'db2', message: "DB2 SQLCODE = 100 (ROW NOT FOUND)" });
    trace.push({ type: 'cobol', message: "CCAUTH: CUSTOMER NOT FOUND IN DATABASE" });
    highlightedLines["ccauth.cbl"].push(68, 69, 70, 71);

    trace.push({ type: 'cics', message: "EXEC CICS SEND MAP('AUTHMAP')" });
    trace.push({ type: 'cics', message: "EXEC CICS RETURN" });
    highlightedLines["ccauth.cbl"].push(117, 121);

    return {
      result: "DECLINED",
      authCode: "000000",
      message: "DECLINED: CUSTOMER NOT FOUND",
      fraudRisk: riskScore,
      fraudStatus,
      trace,
      highlightedLines
    };
  }

  trace.push({ type: 'db2', message: `DB2 SQLCODE = 0 (SUCCESS - CUST ID: ${customerRecord.CUST_ID}, STATUS: ${customerRecord.CUST_STATUS})` });
  highlightedLines["ccauth.cbl"].push(74);

  // Check customer status
  if (customerRecord.CUST_STATUS !== "ACTIVE") {
    trace.push({ type: 'cobol', message: `CCAUTH: DECLINED - ACCOUNT IS SUSPENDED (CUST_STATUS: ${customerRecord.CUST_STATUS})` });
    highlightedLines["ccauth.cbl"].push(75, 76, 77, 78);

    // DB2 Log
    const newTxId = 100000 + db.transactions.length + 1;
    const newTx = { TX_ID: newTxId, CARD_NUM: cardNum, TX_TIME: new Date().toISOString(), AMOUNT: amount, TX_LOCATION: location, TX_STATUS: "DECLINED", REASON: "DECLINED: ACCOUNT SUSPENDED" };
    db.transactions.push(newTx);
    updateDbState(db);

    trace.push({ type: 'db2', message: `DB2 INSERT TRANSACTION_TABLE (STATUS: DECLINED, REASON: ACCOUNT SUSPENDED) -> SQLCODE = 0` });

    trace.push({ type: 'cics', message: "EXEC CICS SEND MAP('AUTHMAP')" });
    trace.push({ type: 'cics', message: "EXEC CICS RETURN" });
    highlightedLines["ccauth.cbl"].push(117, 121);

    return {
      result: "DECLINED",
      authCode: "000000",
      message: "DECLINED: ACCOUNT SUSPENDED",
      fraudRisk: riskScore,
      fraudStatus,
      trace,
      highlightedLines
    };
  }

  // Check Limit
  trace.push({ type: 'cobol', message: `CCAUTH: EVALUATING LIMIT -> BALANCE: $${customerRecord.BALANCE.toFixed(2)} + AMOUNT: $${amount.toFixed(2)} vs CREDIT_LIMIT: $${customerRecord.CREDIT_LIMIT.toFixed(2)}` });
  highlightedLines["ccauth.cbl"].push(80);

  if (customerRecord.BALANCE + amount > customerRecord.CREDIT_LIMIT) {
    trace.push({ type: 'cobol', message: "CCAUTH: DECLINED - INSUFFICIENT LIMIT (CREDIT EXCEEDED)" });
    highlightedLines["ccauth.cbl"].push(81, 82, 83, 84);

    // DB2 Log
    const newTxId = 100000 + db.transactions.length + 1;
    const newTx = { TX_ID: newTxId, CARD_NUM: cardNum, TX_TIME: new Date().toISOString(), AMOUNT: amount, TX_LOCATION: location, TX_STATUS: "DECLINED", REASON: "DECLINED: INSUFFICIENT LIMIT" };
    db.transactions.push(newTx);
    updateDbState(db);

    trace.push({ type: 'db2', message: `DB2 INSERT TRANSACTION_TABLE (STATUS: DECLINED, REASON: INSUFFICIENT LIMIT) -> SQLCODE = 0` });

    trace.push({ type: 'cics', message: "EXEC CICS SEND MAP('AUTHMAP')" });
    trace.push({ type: 'cics', message: "EXEC CICS RETURN" });
    highlightedLines["ccauth.cbl"].push(117, 121);

    return {
      result: "DECLINED",
      authCode: "000000",
      message: "DECLINED: INSUFFICIENT LIMIT",
      fraudRisk: riskScore,
      fraudStatus,
      trace,
      highlightedLines
    };
  }

  // Approve & Update DB2 Balance
  const newBalance = customerRecord.BALANCE + amount;
  trace.push({ type: 'cobol', message: `CCAUTH: ADDING AMOUNT TO BALANCE. NEW BALANCE = $${newBalance.toFixed(2)}` });
  highlightedLines["ccauth.cbl"].push(86);

  trace.push({ type: 'db2', message: `EXEC SQL UPDATE CUSTOMER_TABLE SET BALANCE = ${newBalance.toFixed(2)} WHERE CARD_NUM = '${cardNum}'` });
  highlightedLines["ccauth.cbl"].push(87, 88, 89, 90);

  // Update State
  customerRecord.BALANCE = newBalance;
  
  const authCode = "A" + Math.floor(100000 + Math.random() * 900000).toString().slice(-5);
  trace.push({ type: 'db2', message: "DB2 SQLCODE = 0 (UPDATE SUCCESS)" });
  trace.push({ type: 'cobol', message: `CCAUTH: TRANSACTION APPROVED, AUTH CODE GENERATED: ${authCode}` });
  highlightedLines["ccauth.cbl"].push(92, 93, 94, 95);

  // DB2 Log
  trace.push({ type: 'db2', message: `EXEC SQL INSERT INTO TRANSACTION_TABLE (CARD_NUM, AMOUNT, TX_LOCATION, TX_STATUS, REASON) VALUES ('${cardNum}', ${amount}, '${location}', 'APPROVED', 'TRANSACTION APPROVED')` });
  
  const newTxId = 100000 + db.transactions.length + 1;
  const newTx = { TX_ID: newTxId, CARD_NUM: cardNum, TX_TIME: new Date().toISOString(), AMOUNT: amount, TX_LOCATION: location, TX_STATUS: "APPROVED", REASON: "TRANSACTION APPROVED" };
  db.transactions.push(newTx);
  updateDbState(db);

  trace.push({ type: 'db2', message: `DB2 SQLCODE = 0 (INSERT SUCCESS, TX_ID = ${newTxId})` });
  highlightedLines["ccauth.cbl"].push(103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114);

  trace.push({ type: 'cics', message: "EXEC CICS SEND MAP('AUTHMAP') MAPSET('CCSET') FROM(AUTH-MAP-RECORD)" });
  trace.push({ type: 'cics', message: "EXEC CICS RETURN" });
  highlightedLines["ccauth.cbl"].push(117, 118, 119, 121);
  highlightedLines["mapauth.bms"].push(20, 21, 23);

  return {
    result: "APPROVED",
    authCode,
    message: "TRANSACTION APPROVED",
    fraudRisk: riskScore,
    fraudStatus,
    trace,
    highlightedLines
  };
}
