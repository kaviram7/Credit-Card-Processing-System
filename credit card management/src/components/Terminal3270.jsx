import React, { useState, useEffect } from 'react';
import { Terminal, Shield, Play, HelpCircle, FileText, ArrowRight } from 'lucide-react';
import { simulateCardValidation, simulateTransactionAuthorization, getDbState } from '../utils/mainframeSim';

export default function Terminal3270({ dbState, setDbState, addLogs, setHighlightedLines, setPipelineNode, onTransactionCompleted }) {
  const [screen, setScreen] = useState('MENU'); // MENU, VALD, AUTH, HIST, HELP
  const [menuInput, setMenuInput] = useState('');
  
  // VALD fields
  const [valdCardNum, setValdCardNum] = useState('');
  const [valdExpMon, setValdExpMon] = useState('');
  const [valdExpYr, setValdExpYr] = useState('');
  const [valdCvv, setValdCvv] = useState('');
  const [valdResult, setValdResult] = useState({ status: '', message: '' });

  // AUTH fields
  const [authCardNum, setAuthCardNum] = useState('');
  const [authAmount, setAuthAmount] = useState('50.00');
  const [authLocation, setAuthLocation] = useState('NEW YORK');
  const [authMerchant, setAuthMerchant] = useState('TARGET STORES');
  const [authResult, setAuthResult] = useState({ status: '', code: '', message: '' });

  // HIST fields
  const [histCardNum, setHistCardNum] = useState('');
  const [histResults, setHistResults] = useState([]);
  const [histSearchPerformed, setHistSearchPerformed] = useState(false);

  const [processing, setProcessing] = useState(false);

  // Set default values when choosing templates
  const applyTemplate = (type, data) => {
    setValdResult({ status: '', message: '' });
    setAuthResult({ status: '', code: '', message: '' });
    setHistResults([]);
    setHistSearchPerformed(false);
    
    if (type === 'VALD') {
      setScreen('VALD');
      setValdCardNum(data.cardNum || '');
      setValdExpMon(data.mon || '12');
      setValdExpYr(data.yr || '28');
      setValdCvv(data.cvv || '123');
    } else if (type === 'AUTH') {
      setScreen('AUTH');
      setAuthCardNum(data.cardNum || '');
      setAuthAmount(data.amount || '50.00');
      setAuthLocation(data.loc || 'NEW YORK');
      setAuthMerchant(data.merch || 'TARGET STORES');
    } else if (type === 'HIST') {
      setScreen('HIST');
      setHistCardNum(data.cardNum || '');
    }
  };

  const handleMenuSubmit = (e) => {
    e?.preventDefault();
    const cmd = menuInput.trim().toUpperCase();
    setMenuInput('');
    
    if (cmd === 'VALD') setScreen('VALD');
    else if (cmd === 'AUTH') setScreen('AUTH');
    else if (cmd === 'HIST') setScreen('HIST');
    else if (cmd === 'HELP') setScreen('HELP');
    else {
      addLogs([{ type: 'cics', message: `DFHAC2206: TRANSACTION '${cmd}' IS NOT RECOGNIZED` }]);
    }
  };

  const runPipelineAnimation = (steps, finalCallback) => {
    setProcessing(true);
    let stepIndex = 0;

    const executeStep = () => {
      if (stepIndex >= steps.length) {
        setProcessing(false);
        setPipelineNode(null);
        finalCallback();
        return;
      }

      const currentStep = steps[stepIndex];
      setPipelineNode(currentStep.node);
      addLogs(currentStep.logs);
      
      // Update code highlights dynamically
      if (currentStep.highlights) {
        setHighlightedLines(currentStep.highlights);
      }

      stepIndex++;
      setTimeout(executeStep, 450); // Speed of mainframe flow animation
    };

    executeStep();
  };

  const handleValdSubmit = (e) => {
    e?.preventDefault();
    if (!valdCardNum) return;

    // Split trace logs into step-by-step pipeline phases
    const res = simulateCardValidation(valdCardNum, valdExpMon, valdExpYr, valdCvv);
    
    const steps = [
      { 
        node: 'merchant', 
        logs: res.trace.filter(t => t.message.includes('CICS TRANSACTION') || t.message.includes('RECEIVE')),
        highlights: { "mapvald.bms": [4, 5, 8, 9, 11, 12, 14, 15, 17, 18], "ccvald.cbl": [40, 41, 42, 43] }
      },
      { 
        node: 'cobol_vald', 
        logs: res.trace.filter(t => t.message.includes('LUHN') || t.message.includes('CHECKSUM')),
        highlights: { "ccvald.cbl": [45, 46, 48, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 90] }
      },
      { 
        node: 'db2', 
        logs: res.trace.filter(t => t.message.includes('EXEC SQL') || t.message.includes('SQLCODE =')),
        highlights: { "ccvald.cbl": [56, 57, 58, 59, 60, 61, 63, 67, 68, 69, 74], "db2schema.sql": [12, 13, 14, 15, 16, 17, 18] }
      },
      { 
        node: 'cics', 
        logs: res.trace.filter(t => t.message.includes('SEND MAP') || t.message.includes('RETURN') || t.message.includes('SUCCESSFUL') || t.message.includes('DECLINED')),
        highlights: { "ccvald.cbl": [93, 94, 95, 96, 97, 100, 101, 102, 103, 104, 107, 108, 109, 110, 113, 114, 116, 117, 118, 119, 121], "mapvald.bms": [20, 21, 23, 24] }
      }
    ];

    runPipelineAnimation(steps, () => {
      setValdResult({ status: res.result, message: res.message });
      setDbState(getDbState());
      if (onTransactionCompleted) onTransactionCompleted();
    });
  };

  const handleAuthSubmit = (e) => {
    e?.preventDefault();
    if (!authCardNum || !authAmount) return;

    const res = simulateTransactionAuthorization(authCardNum, authAmount, authLocation, authMerchant);

    const steps = [
      { 
        node: 'merchant', 
        logs: res.trace.filter(t => t.message.includes('CICS TRANSACTION') || t.message.includes('RECEIVE')),
        highlights: { "mapauth.bms": [4, 5, 8, 9, 11, 12, 14, 15, 17, 18], "ccauth.cbl": [38, 39, 40, 41] }
      },
      { 
        node: 'cobol_fraud', 
        logs: res.trace.filter(t => t.message.includes('CCFRAD') || t.message.includes('RULE') || t.message.includes('RISK SCORE') || t.message.includes('SUSPICIOUS')),
        highlights: { "ccauth.cbl": [46, 47, 48, 49, 50, 51], "ccfrad.cbl": [24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 37, 38, 39, 42, 43, 44, 45, 46, 47, 49, 50, 51, 55, 56, 57, 58, 59, 60, 61, 63, 65, 66, 67, 68, 72, 73, 75, 76, 80] }
      },
      { 
        node: 'db2', 
        logs: res.trace.filter(t => t.message.includes('SELECT CUST_ID') || t.message.includes('SQLCODE = 100') || t.message.includes('SQLCODE = 0 (SUCCESS')),
        highlights: { "ccauth.cbl": [62, 63, 64, 65, 66, 74], "db2schema.sql": [4, 5, 6, 7, 8, 9, 10] }
      },
      { 
        node: 'cobol_auth', 
        logs: res.trace.filter(t => t.message.includes('EVALUATING LIMIT') || t.message.includes('ADDING AMOUNT') || t.message.includes('UPDATE SUCCESS') || t.message.includes('APPROVED, AUTH CODE')),
        highlights: { "ccauth.cbl": [75, 76, 77, 78, 80, 81, 82, 83, 84, 86, 92, 93, 94, 95] }
      },
      { 
        node: 'db2', 
        logs: res.trace.filter(t => t.message.includes('UPDATE CUSTOMER_TABLE') || t.message.includes('INSERT INTO TRANSACTION_TABLE') || t.message.includes('INSERT SUCCESS')),
        highlights: { "ccauth.cbl": [87, 88, 89, 90, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114], "db2schema.sql": [20, 21, 22, 23, 24, 25, 26, 27, 28] }
      },
      { 
        node: 'cics', 
        logs: res.trace.filter(t => t.message.includes('SEND MAP') || t.message.includes('RETURN')),
        highlights: { "ccauth.cbl": [117, 118, 119, 121], "mapauth.bms": [20, 21, 23] }
      }
    ];

    runPipelineAnimation(steps, () => {
      setAuthResult({ status: res.result, code: res.authCode, message: res.message });
      setDbState(getDbState());
      if (onTransactionCompleted) onTransactionCompleted();
    });
  };

  const handleHistSubmit = (e) => {
    e?.preventDefault();
    if (!histCardNum) return;

    setProcessing(true);
    setPipelineNode('db2');
    addLogs([
      { type: 'cics', message: "CICS TRANSACTION 'HIST' INITIALIZED" },
      { type: 'db2', message: `EXEC SQL SELECT TX_ID, AMOUNT, TX_LOCATION, TX_STATUS, REASON FROM TRANSACTION_TABLE WHERE CARD_NUM = '${histCardNum}' ORDER BY TX_TIME DESC` }
    ]);
    
    setTimeout(() => {
      const db = getDbState();
      const cardTxs = db.transactions.filter(t => t.CARD_NUM === histCardNum);
      
      addLogs([
        { type: 'db2', message: `DB2 SQLCODE = 0, FETCHED ${cardTxs.length} ROWS` },
        { type: 'cics', message: "EXEC CICS SEND MAP('HISTMAP') MAPSET('CCSET')" },
        { type: 'cics', message: "EXEC CICS RETURN" }
      ]);
      
      setHistResults(cardTxs.slice(-4)); // only show last 4 records in typical 3270 screen size
      setHistSearchPerformed(true);
      setPipelineNode(null);
      setProcessing(false);
    }, 800);
  };

  const handleClear = () => {
    setValdCardNum('');
    setValdExpMon('');
    setValdExpYr('');
    setValdCvv('');
    setValdResult({ status: '', message: '' });

    setAuthCardNum('');
    setAuthAmount('50.00');
    setAuthLocation('NEW YORK');
    setAuthMerchant('TARGET STORES');
    setAuthResult({ status: '', code: '', message: '' });

    setHistCardNum('');
    setHistResults([]);
    setHistSearchPerformed(false);

    addLogs([{ type: 'cics', message: "CICS SCREEN MAP FIELDS RESET" }]);
  };

  return (
    <div className="terminal-view-layout">
      {/* 1. Terminal Monitor */}
      <div className="crt-cabinet">
        <div className="crt-screen-wrapper">
          <div className="crt-glow-overlay"></div>
          <div className="crt-scanlines"></div>
          
          <div className="crt-content">
            {/* Terminal Header */}
            <div className="term-header">
              <span className="term-title">IBM 3270 Mainframe Monitor</span>
              <span className="term-info">
                <span>SYSTEM: ONLINE</span>
                <span>TERM: VT220</span>
              </span>
            </div>

            {/* Terminal Body */}
            <div className="term-body">
              {processing ? (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem', color: 'var(--term-yellow)' }}>
                  <div className="pulse-circle" style={{ position: 'relative', width: '20px', height: '20px' }}></div>
                  <p className="glow-text-yellow">EXECUTING MAINFRAME CICS TX...</p>
                  <p style={{ fontSize: '0.95rem', color: 'var(--term-green-dim)' }}>COMMUNICATING WITH DB2 & COBOL PROGRAM</p>
                </div>
              ) : (
                <>
                  {screen === 'MENU' && (
                    <form onSubmit={handleMenuSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div className="glow-text-green" style={{ fontSize: '1.25rem', textAlign: 'center', marginBottom: '1rem' }}>
                        CREDIT CARD SYSTEM ADMINISTRATION
                      </div>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', color: 'var(--term-green)' }}>
                        <p>SELECT TRANSACTION MODULE FROM LIST:</p>
                        <p style={{ marginLeft: '1rem' }}>- <span style={{ color: 'var(--term-neutral)' }}>VALD</span> : CARD VALIDATION PROGRAM (CCVALD)</p>
                        <p style={{ marginLeft: '1rem' }}>- <span style={{ color: 'var(--term-neutral)' }}>AUTH</span> : TRANSACTION AUTHORIZATION (CCAUTH)</p>
                        <p style={{ marginLeft: '1rem' }}>- <span style={{ color: 'var(--term-neutral)' }}>HIST</span> : ACCOUNT TRANSACTION HISTORY SEARCH</p>
                        <p style={{ marginLeft: '1rem' }}>- <span style={{ color: 'var(--term-neutral)' }}>HELP</span> : SCENARIO SCENIC WORKOUT MANUAL</p>
                      </div>

                      <div className="term-field-row" style={{ marginTop: '2rem' }}>
                        <span className="term-label">ENTER TRANS CODE:</span>
                        <div className="term-input-wrapper">
                          <input
                            type="text"
                            maxLength="4"
                            className="term-input"
                            value={menuInput}
                            onChange={(e) => setMenuInput(e.target.value)}
                            autoFocus
                            placeholder="____"
                          />
                        </div>
                      </div>
                    </form>
                  )}

                  {screen === 'VALD' && (
                    <form onSubmit={handleValdSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      <div className="glow-text-green" style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>CICS TRANS: VALD - CARD CHECKER</div>
                      
                      <div className="term-field-row">
                        <span className="term-label">CARD NUMBER:</span>
                        <input
                          type="text"
                          maxLength="16"
                          className="term-input"
                          value={valdCardNum}
                          onChange={(e) => setValdCardNum(e.target.value.replace(/\D/g, ''))}
                          placeholder="4111111111111111"
                        />
                      </div>
                      
                      <div className="term-field-row">
                        <span className="term-label">EXPIRY MON (MM):</span>
                        <input
                          type="text"
                          maxLength="2"
                          style={{ width: '60px' }}
                          className="term-input"
                          value={valdExpMon}
                          onChange={(e) => setValdExpMon(e.target.value.replace(/\D/g, ''))}
                          placeholder="12"
                        />
                        <span className="term-label" style={{ width: 'auto', marginLeft: '1.5rem' }}>YEAR (YY):</span>
                        <input
                          type="text"
                          maxLength="2"
                          style={{ width: '60px' }}
                          className="term-input"
                          value={valdExpYr}
                          onChange={(e) => setValdExpYr(e.target.value.replace(/\D/g, ''))}
                          placeholder="28"
                        />
                      </div>

                      <div className="term-field-row">
                        <span className="term-label">CVV CODE:</span>
                        <input
                          type="text"
                          maxLength="3"
                          style={{ width: '80px' }}
                          className="term-input"
                          value={valdCvv}
                          onChange={(e) => setValdCvv(e.target.value.replace(/\D/g, ''))}
                          placeholder="123"
                        />
                      </div>

                      {valdResult.status && (
                        <div style={{ marginTop: '1.25rem', borderTop: '1px dashed var(--term-green-dim)', paddingTop: '0.8rem' }}>
                          <p>VALIDATION RESULT: <span className="term-text-result" style={{ color: valdResult.status === 'APPROVED' ? 'var(--term-green)' : 'var(--term-yellow)' }}>{valdResult.status}</span></p>
                          <p>STATUS MESSAGE  : <span className="term-text-result">{valdResult.message}</span></p>
                        </div>
                      )}
                    </form>
                  )}

                  {screen === 'AUTH' && (
                    <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      <div className="glow-text-green" style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>CICS TRANS: AUTH - REALTIME AUTHORIZATION</div>

                      <div className="term-field-row">
                        <span className="term-label">CARD NUMBER:</span>
                        <input
                          type="text"
                          maxLength="16"
                          className="term-input"
                          value={authCardNum}
                          onChange={(e) => setAuthCardNum(e.target.value.replace(/\D/g, ''))}
                          placeholder="4111111111111111"
                        />
                      </div>

                      <div className="term-field-row">
                        <span className="term-label">AMOUNT ($):</span>
                        <input
                          type="text"
                          className="term-input"
                          value={authAmount}
                          onChange={(e) => setAuthAmount(e.target.value)}
                          placeholder="100.00"
                        />
                      </div>

                      <div className="term-field-row">
                        <span className="term-label">LOCATION:</span>
                        <input
                          type="text"
                          maxLength="20"
                          className="term-input"
                          value={authLocation}
                          onChange={(e) => setAuthLocation(e.target.value.toUpperCase())}
                          placeholder="NEW YORK"
                        />
                      </div>

                      <div className="term-field-row">
                        <span className="term-label">MERCHANT:</span>
                        <input
                          type="text"
                          maxLength="20"
                          className="term-input"
                          value={authMerchant}
                          onChange={(e) => setAuthMerchant(e.target.value.toUpperCase())}
                          placeholder="AMAZON RETAIL"
                        />
                      </div>

                      {authResult.status && (
                        <div style={{ marginTop: '0.8rem', borderTop: '1px dashed var(--term-green-dim)', paddingTop: '0.6rem', fontSize: '1.05rem' }}>
                          <p>AUTH STATUS   : <span className="term-text-result" style={{ color: authResult.status === 'APPROVED' ? 'var(--term-green)' : 'var(--term-yellow)' }}>{authResult.status}</span></p>
                          <p>AUTH CODE     : <span className="term-text-result" style={{ color: 'var(--term-neutral)' }}>{authResult.code}</span></p>
                          <p>STATUS MESSAGE : <span className="term-text-result">{authResult.message}</span></p>
                        </div>
                      )}
                    </form>
                  )}

                  {screen === 'HIST' && (
                    <form onSubmit={handleHistSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      <div className="glow-text-green" style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>CICS TRANS: HIST - AUDIT HISTORY</div>
                      
                      <div className="term-field-row">
                        <span className="term-label">CARD NUMBER:</span>
                        <input
                          type="text"
                          maxLength="16"
                          className="term-input"
                          value={histCardNum}
                          onChange={(e) => setHistCardNum(e.target.value.replace(/\D/g, ''))}
                          placeholder="4111111111111111"
                        />
                      </div>

                      {histSearchPerformed && (
                        <div style={{ marginTop: '0.5rem', borderTop: '1px dashed var(--term-green-dim)', paddingTop: '0.5rem', fontSize: '0.9rem' }}>
                          <p style={{ color: 'var(--term-neutral)', marginBottom: '0.3rem' }}>DB2 AUDIT LOG TABLE RECORDS:</p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                            <div style={{ display: 'flex', borderBottom: '1px solid var(--term-green-dim)', paddingBottom: '0.15rem', color: 'var(--term-green-dim)', fontWeight: 'bold' }}>
                              <span style={{ width: '60px' }}>TX ID</span>
                              <span style={{ width: '80px' }}>AMOUNT</span>
                              <span style={{ width: '90px' }}>LOCATION</span>
                              <span style={{ width: '80px' }}>STATUS</span>
                            </div>
                            {histResults.map((tx, idx) => (
                              <div key={idx} style={{ display: 'flex', color: tx.TX_STATUS === 'APPROVED' ? 'var(--term-green)' : 'var(--term-yellow)' }}>
                                <span style={{ width: '60px' }}>{tx.TX_ID}</span>
                                <span style={{ width: '80px' }}>${tx.AMOUNT.toFixed(2)}</span>
                                <span style={{ width: '90px' }}>{tx.TX_LOCATION}</span>
                                <span style={{ width: '80px' }}>{tx.TX_STATUS}</span>
                              </div>
                            ))}
                            {histResults.length === 0 && (
                              <p style={{ color: 'var(--term-yellow)', marginTop: '0.4rem' }}>NO TX FOUND IN DB2 FOR THIS CARD</p>
                            )}
                          </div>
                        </div>
                      )}
                    </form>
                  )}

                  {screen === 'HELP' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.95rem', overflowY: 'auto', maxHeight: '280px' }}>
                      <div className="glow-text-green" style={{ fontSize: '1.1rem' }}>SYSTEM SCENARIO REFERENCE MANUAL</div>
                      <p style={{ color: 'var(--term-neutral)' }}>SCENARIO 1: VALID CARD VALIDATION</p>
                      <p style={{ color: 'var(--term-green-dim)', fontSize: '0.85rem', marginLeft: '0.5rem' }}>Use card: 4111-1111-1111-1111. Expiry: 12/28. CVV: 123. Returns card APPROVED.</p>
                      
                      <p style={{ color: 'var(--term-neutral)' }}>SCENARIO 2: BLOCKED ACCOUNT DEFEAT</p>
                      <p style={{ color: 'var(--term-green-dim)', fontSize: '0.85rem', marginLeft: '0.5rem' }}>Use card: 4000-0000-0000-0002. Expiry: 03/27. CVV: 789. Returns DECLINED - BLOCKED.</p>

                      <p style={{ color: 'var(--term-neutral)' }}>SCENARIO 3: INSUFFICIENT LIMITS</p>
                      <p style={{ color: 'var(--term-green-dim)', fontSize: '0.85rem', marginLeft: '0.5rem' }}>Use card: 4222-2222-2222-2220. Try AUTH trans of $100. Balance is $4950, limit $5000. Returns DECLINED: INSUFFICIENT LIMIT.</p>

                      <p style={{ color: 'var(--term-neutral)' }}>SCENARIO 4: FRAUD VELOCITY TRIGGER</p>
                      <p style={{ color: 'var(--term-green-dim)', fontSize: '0.85rem', marginLeft: '0.5rem' }}>Submit AUTH transaction 3 times rapidly for same card. Trigger flags velocity check, risk score is raised, system rejects transaction.</p>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Terminal Footer */}
            <div className="term-footer">
              <span>CICS TRANSACTION: {screen}</span>
              <span>
                {screen !== 'MENU' ? 'F3=MENU ' : ''}
                F12=RESET {screen !== 'MENU' ? 'ENTER=SUBMIT' : 'ENTER=MENU'}
              </span>
            </div>
          </div>
        </div>

        {/* Console Keyboard controls block */}
        <div style={{ marginTop: '1.25rem', borderTop: '2px solid #2d3139', paddingTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {screen !== 'MENU' && (
            <button 
              className="nav-tab" 
              onClick={() => { setScreen('MENU'); setValdResult({ status: '', message: '' }); setAuthResult({ status: '', code: '', message: '' }); }}
              style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem', background: '#374151', color: 'white' }}
              disabled={processing}
            >
              F3 (Exit to Menu)
            </button>
          )}
          <button 
            className="nav-tab" 
            onClick={handleClear}
            style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem', background: '#4b5563', color: 'white' }}
            disabled={processing}
          >
            F12 (Clear Map)
          </button>
          {screen === 'VALD' && (
            <button 
              className="nav-tab" 
              onClick={handleValdSubmit}
              style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem', background: 'var(--success)', color: 'white', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              disabled={processing || !valdCardNum}
            >
              <Play size={12} /> ENTER (Submit)
            </button>
          )}
          {screen === 'AUTH' && (
            <button 
              className="nav-tab" 
              onClick={handleAuthSubmit}
              style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem', background: 'var(--success)', color: 'white', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              disabled={processing || !authCardNum}
            >
              <Play size={12} /> ENTER (Submit)
            </button>
          )}
          {screen === 'HIST' && (
            <button 
              className="nav-tab" 
              onClick={handleHistSubmit}
              style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem', background: 'var(--success)', color: 'white', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              disabled={processing || !histCardNum}
            >
              <Play size={12} /> ENTER (Submit)
            </button>
          )}
          {screen === 'MENU' && (
            <button 
              className="nav-tab" 
              onClick={handleMenuSubmit}
              style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem', background: 'var(--success)', color: 'white' }}
              disabled={processing}
            >
              ENTER (Menu Select)
            </button>
          )}
        </div>
      </div>

      {/* 2. Scenario Sandbox Quick Launch */}
      <div className="templates-card">
        <h3 className="panel-title" style={{ fontSize: '0.85rem', marginBottom: '0.25rem' }}>
          <Shield size={16} /> Interactive Learning Scenarios
        </h3>
        <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
          Click any pre-packaged scenario below to auto-fill the terminal fields and test card validations, limits, or fraud triggers.
        </p>
        
        <div className="template-list">
          <button 
            className="template-button"
            onClick={() => applyTemplate('VALD', { cardNum: '4111111111111111', mon: '12', yr: '28', cvv: '123' })}
            disabled={processing}
          >
            <div className="template-card-info">
              <span className="template-card-num">Check Card Validation (Luhn Check)</span>
              <span className="template-card-desc">Tests card format algorithm and verifies details against DB2 records</span>
            </div>
            <span className="template-tag valid">VALD (OK)</span>
          </button>

          <button 
            className="template-button"
            onClick={() => applyTemplate('VALD', { cardNum: '4000000000000002', mon: '03', yr: '27', cvv: '789' })}
            disabled={processing}
          >
            <div className="template-card-info">
              <span className="template-card-num">Validation: Blocked/Inactive Card</span>
              <span className="template-card-desc">Queries DB2 CARD_TABLE status check to decline blocked credentials</span>
            </div>
            <span className="template-tag blocked">VALD (FAIL)</span>
          </button>

          <button 
            className="template-button"
            onClick={() => applyTemplate('AUTH', { cardNum: '4111111111111111', amount: '250.00', loc: 'NEW YORK', merch: 'AMAZON ONLINE' })}
            disabled={processing}
          >
            <div className="template-card-info">
              <span className="template-card-num">Authorize Transaction: Normal</span>
              <span className="template-card-desc">Check balance, limit, run fraud rules (safe), update DB2, and return auth code</span>
            </div>
            <span className="template-tag valid">AUTH (OK)</span>
          </button>

          <button 
            className="template-button"
            onClick={() => applyTemplate('AUTH', { cardNum: '4222222222222220', amount: '120.00', loc: 'BOSTON', merch: 'APPLE STORE' })}
            disabled={processing}
          >
            <div className="template-card-info">
              <span className="template-card-num">Decline: Insufficient Credit Limit</span>
              <span className="template-card-desc">Evaluates credit check math inside COBOL program CCAUTH</span>
            </div>
            <span className="template-tag limit">AUTH (FAIL)</span>
          </button>

          <button 
            className="template-button"
            onClick={() => applyTemplate('AUTH', { cardNum: '5555555555555555', amount: '500.00', loc: 'PARIS', merch: 'HOTEL DE PARIS' })}
            disabled={processing}
          >
            <div className="template-card-info">
              <span className="template-card-num">Fraud Check: Location Geo Shift</span>
              <span className="template-card-desc">Checks if user is charging in Paris immediately after previous New York charge</span>
            </div>
            <span className="template-tag limit" style={{ background: 'rgba(239, 68, 68, 0.12)', color: 'var(--error)' }}>FRAUD GEO</span>
          </button>

          <button 
            className="template-button"
            onClick={() => applyTemplate('HIST', { cardNum: '4111111111111111' })}
            disabled={processing}
          >
            <div className="template-card-info">
              <span className="template-card-num">View Account Audit History</span>
              <span className="template-card-desc">Simulate select queries on DB2 TRANSACTION_TABLE log entries</span>
            </div>
            <span className="template-tag valid" style={{ background: 'rgba(6, 182, 212, 0.12)', color: 'var(--info)' }}>AUDIT</span>
          </button>
        </div>

        <div style={{ marginTop: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)', fontSize: '0.72rem', lineHeight: 1.4 }}>
          <HelpCircle size={14} style={{ color: 'var(--primary)', flexShrink: 0 }} />
          <span>Select any scenario. To view the COBOL/CICS code block executed by the mainframe, click on the **Source Inspector** tab after the simulation completes!</span>
        </div>
      </div>
    </div>
  );
}
