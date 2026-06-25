import React, { useState } from 'react';
import { Database, Users, CreditCard, Activity, RefreshCw, AlertTriangle, ShieldCheck, DollarSign, ListOrdered, Settings } from 'lucide-react';
import { getDbState, updateDbState, initDb } from '../utils/mainframeSim';

export default function Dashboard({ dbState, setDbState, pipelineNode = null }) {
  const [activeDbTab, setActiveDbTab] = useState('CUSTOMER_TABLE');

  // Destructure DB
  const { customers, cards, transactions, fraudRules } = dbState;

  // Stats calculation
  const totalTxs = transactions.length;
  const approvedTxs = transactions.filter(t => t.TX_STATUS === 'APPROVED').length;
  const declinedTxs = totalTxs - approvedTxs;
  const approvalRate = totalTxs > 0 ? ((approvedTxs / totalTxs) * 100).toFixed(1) : "0.0";
  const fraudFlagged = transactions.filter(t => t.REASON && t.REASON.includes('FRAUD')).length;

  const handleResetDb = () => {
    initDb(true);
    setDbState(getDbState());
  };

  const handleToggleCustomerStatus = (cardNum) => {
    const updatedCustomers = customers.map(c => {
      if (c.CARD_NUM === cardNum) {
        return { ...c, CUST_STATUS: c.CUST_STATUS === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' };
      }
      return c;
    });
    const newState = { ...dbState, customers: updatedCustomers };
    setDbState(newState);
    updateDbState(newState);
  };

  const handleToggleCardStatus = (cardNum) => {
    const updatedCards = cards.map(c => {
      if (c.CARD_NUM === cardNum) {
        let nextStatus = 'ACTIVE';
        if (c.CARD_STATUS === 'ACTIVE') nextStatus = 'BLOCKED';
        else if (c.CARD_STATUS === 'BLOCKED') nextStatus = 'INACTIVE';
        return { ...c, CARD_STATUS: nextStatus };
      }
      return c;
    });
    const newState = { ...dbState, cards: updatedCards };
    setDbState(newState);
    updateDbState(newState);
  };

  const handleResetBalance = (cardNum) => {
    const updatedCustomers = customers.map(c => {
      if (c.CARD_NUM === cardNum) {
        return { ...c, BALANCE: 0.00 };
      }
      return c;
    });
    const newState = { ...dbState, customers: updatedCustomers };
    setDbState(newState);
    updateDbState(newState);
  };

  const handleUpdateFraudThreshold = (key, value) => {
    const updatedRules = { ...fraudRules, [key]: value };
    const newState = { ...dbState, fraudRules: updatedRules };
    setDbState(newState);
    updateDbState(newState);
  };

  return (
    <div className="dashboard-grid">
      {/* Left side: Stats, Pipeline flow, DB2 browser */}
      <div className="dashboard-left">
        {/* Quick Stat Widgets */}
        <div className="dashboard-stat-row">
          <div className="mini-stat-card">
            <div className="mini-stat-icon blue">
              <Activity size={18} />
            </div>
            <div className="mini-stat-info">
              <span className="mini-stat-label">Total Transactions</span>
              <span className="mini-stat-value">{totalTxs}</span>
            </div>
          </div>

          <div className="mini-stat-card">
            <div className="mini-stat-icon green">
              <ShieldCheck size={18} />
            </div>
            <div className="mini-stat-info">
              <span className="mini-stat-label">Approval Rate</span>
              <span className="mini-stat-value">{approvalRate}%</span>
            </div>
          </div>

          <div className="mini-stat-card">
            <div className="mini-stat-icon amber">
              <AlertTriangle size={18} />
            </div>
            <div className="mini-stat-info">
              <span className="mini-stat-label">Fraud Flags</span>
              <span className="mini-stat-value">{fraudFlagged}</span>
            </div>
          </div>

          <div className="mini-stat-card">
            <div className="mini-stat-icon">
              <Database size={18} />
            </div>
            <div className="mini-stat-info">
              <span className="mini-stat-label">DB2 Records</span>
              <span className="mini-stat-value">{customers.length + cards.length}</span>
            </div>
          </div>
        </div>

        {/* Real-time Pipeline visualizer */}
        <div className="pipeline-card">
          <h3 className="panel-title" style={{ fontSize: '0.85rem' }}>
            <Activity size={16} /> Real-Time Mainframe Execution Pipeline
          </h3>
          <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            Traces active transaction processing across terminal systems, security rules, and databases.
          </p>

          <div className="pipeline-nodes">
            <div className="pipeline-line"></div>
            
            <div className={`pipeline-node ${pipelineNode === 'merchant' ? 'active' : ''}`}>
              <CreditCard />
              <span className="pipeline-node-label">Merchant Terminal</span>
              {pipelineNode === 'merchant' && <span className="pulse-circle"></span>}
            </div>

            <div className={`pipeline-node ${pipelineNode === 'cics' ? 'active' : ''}`}>
              <RefreshCw />
              <span className="pipeline-node-label">CICS Screen Map</span>
              {pipelineNode === 'cics' && <span className="pulse-circle"></span>}
            </div>

            <div className={`pipeline-node ${pipelineNode === 'cobol_vald' || pipelineNode === 'cobol_auth' ? 'active' : ''}`}>
              <ListOrdered />
              <span className="pipeline-node-label">COBOL Logic</span>
              {(pipelineNode === 'cobol_vald' || pipelineNode === 'cobol_auth') && <span className="pulse-circle"></span>}
            </div>

            <div className={`pipeline-node ${pipelineNode === 'cobol_fraud' ? 'active' : ''}`}>
              <ShieldCheck />
              <span className="pipeline-node-label">Fraud Evaluator</span>
              {pipelineNode === 'cobol_fraud' && <span className="pulse-circle"></span>}
            </div>

            <div className={`pipeline-node ${pipelineNode === 'db2' ? 'active' : ''}`}>
              <Database />
              <span className="pipeline-node-label">DB2 Database</span>
              {pipelineNode === 'db2' && <span className="pulse-circle"></span>}
            </div>
          </div>
        </div>

        {/* DB2 Browser Card */}
        <div className="db2-card">
          <div className="panel-header" style={{ borderBottom: 'none', marginBottom: '0.5rem' }}>
            <h3 className="panel-title" style={{ fontSize: '0.85rem' }}>
              <Database size={16} /> DB2 Database Explorer
            </h3>
            <button 
              className="nav-tab" 
              onClick={handleResetDb}
              style={{ fontSize: '0.7rem', padding: '0.3rem 0.6rem', border: '1px solid var(--border-color)', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
            >
              <RefreshCw size={12} /> Reset Database
            </button>
          </div>

          {/* Database table tabs */}
          <div className="db-selector">
            <button 
              className={`db-tab ${activeDbTab === 'CUSTOMER_TABLE' ? 'active' : ''}`}
              onClick={() => setActiveDbTab('CUSTOMER_TABLE')}
            >
              CUSTOMER_TABLE
            </button>
            <button 
              className={`db-tab ${activeDbTab === 'CARD_TABLE' ? 'active' : ''}`}
              onClick={() => setActiveDbTab('CARD_TABLE')}
            >
              CARD_TABLE
            </button>
            <button 
              className={`db-tab ${activeDbTab === 'TRANSACTION_TABLE' ? 'active' : ''}`}
              onClick={() => setActiveDbTab('TRANSACTION_TABLE')}
            >
              TRANSACTION_TABLE
            </button>
          </div>

          {/* Database tables view */}
          <div className="table-wrapper">
            {activeDbTab === 'CUSTOMER_TABLE' && (
              <table className="db2-table">
                <thead>
                  <tr>
                    <th>CUST_ID</th>
                    <th>NAME</th>
                    <th>CARD_NUMBER</th>
                    <th>CREDIT_LIMIT</th>
                    <th>BALANCE</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((cust, idx) => (
                    <tr key={idx} style={{ opacity: cust.CUST_STATUS === 'SUSPENDED' ? 0.6 : 1 }}>
                      <td>{cust.CUST_ID}</td>
                      <td style={{ color: 'white', fontWeight: 500 }}>{cust.Name}</td>
                      <td>{cust.CARD_NUM}</td>
                      <td>${cust.CREDIT_LIMIT.toFixed(2)}</td>
                      <td>${cust.BALANCE.toFixed(2)}</td>
                      <td>
                        <span className={`status-indicator ${cust.CUST_STATUS.toLowerCase()}`}>
                          {cust.CUST_STATUS}
                        </span>
                      </td>
                      <td style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          onClick={() => handleToggleCustomerStatus(cust.CARD_NUM)}
                          style={{ background: cust.CUST_STATUS === 'ACTIVE' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)', border: 'none', color: cust.CUST_STATUS === 'ACTIVE' ? 'var(--error)' : 'var(--success)', padding: '0.2rem 0.4rem', borderRadius: '4px', fontSize: '0.65rem', cursor: 'pointer' }}
                        >
                          {cust.CUST_STATUS === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleResetBalance(cust.CARD_NUM)}
                          style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: 'var(--text-secondary)', padding: '0.2rem 0.4rem', borderRadius: '4px', fontSize: '0.65rem', cursor: 'pointer' }}
                        >
                          Reset Bal
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeDbTab === 'CARD_TABLE' && (
              <table className="db2-table">
                <thead>
                  <tr>
                    <th>CARD_NUMBER</th>
                    <th>CVV</th>
                    <th>EXP_DATE</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {cards.map((card, idx) => (
                    <tr key={idx} style={{ opacity: card.CARD_STATUS !== 'ACTIVE' ? 0.6 : 1 }}>
                      <td>{card.CARD_NUM}</td>
                      <td>{card.CVV_CODE}</td>
                      <td>{card.EXP_DATE}</td>
                      <td>
                        <span className={`status-indicator ${card.CARD_STATUS.toLowerCase()}`}>
                          {card.CARD_STATUS}
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={() => handleToggleCardStatus(card.CARD_NUM)}
                          style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: 'white', padding: '0.2rem 0.4rem', borderRadius: '4px', fontSize: '0.65rem', cursor: 'pointer' }}
                        >
                          Cycle Status
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeDbTab === 'TRANSACTION_TABLE' && (
              <table className="db2-table">
                <thead>
                  <tr>
                    <th>TX_ID</th>
                    <th>CARD_NUMBER</th>
                    <th>TIME</th>
                    <th>AMOUNT</th>
                    <th>LOCATION</th>
                    <th>STATUS</th>
                    <th>REASON</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.slice().reverse().map((tx, idx) => (
                    <tr key={idx}>
                      <td>{tx.TX_ID}</td>
                      <td>{tx.CARD_NUM}</td>
                      <td>{new Date(tx.TX_TIME).toLocaleTimeString()}</td>
                      <td style={{ color: tx.TX_STATUS === 'APPROVED' ? 'var(--success)' : 'var(--error)', fontWeight: 600 }}>
                        ${tx.AMOUNT.toFixed(2)}
                      </td>
                      <td>{tx.TX_LOCATION}</td>
                      <td>
                        <span className={`status-indicator ${tx.TX_STATUS.toLowerCase()}`}>
                          {tx.TX_STATUS}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontStyle: 'italic', fontSize: '0.7rem' }}>
                        {tx.REASON}
                      </td>
                    </tr>
                  ))}
                  {transactions.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-secondary)' }}>
                        No transactions registered. Process a transaction via the CICS terminal screen.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Right side: Fraud setting rules configurations */}
      <div className="fraud-settings-card">
        <h3 className="panel-title" style={{ fontSize: '0.85rem' }}>
          <Settings size={16} /> Fraud Evaluator Config (CCFRAD)
        </h3>
        <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '-0.5rem' }}>
          Update thresholds monitored by the `CCFRAD` rules subprogram dynamically.
        </p>

        {/* Setting 1: High Single Amount limit */}
        <div className="fraud-rule-item">
          <div className="fraud-rule-row">
            <span className="fraud-rule-title">Single Transaction Limit</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>$</span>
              <input
                type="number"
                className="fraud-rule-input"
                value={fraudRules.singleAmountLimit}
                onChange={(e) => handleUpdateFraudThreshold('singleAmountLimit', parseInt(e.target.value) || 0)}
              />
            </div>
          </div>
          <p className="fraud-rule-desc">Transactions exceeding this limit are flagged as suspicious (+40 Risk Points).</p>
        </div>

        {/* Setting 2: Velocity Limit */}
        <div className="fraud-rule-item">
          <div className="fraud-rule-row">
            <span className="fraud-rule-title">Velocity Rate Limit</span>
            <input
              type="number"
              className="fraud-rule-input"
              value={fraudRules.velocityLimit}
              onChange={(e) => handleUpdateFraudThreshold('velocityLimit', parseInt(e.target.value) || 0)}
            />
          </div>
          <p className="fraud-rule-desc">Max approved transactions allowed within a 10-minute window before blocking (+50 Risk Points).</p>
        </div>

        {/* Setting 3: Geographic Check toggle */}
        <div className="fraud-rule-item">
          <div className="fraud-rule-row">
            <span className="fraud-rule-title">Impossible Location Check</span>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={fraudRules.locationCheck}
                onChange={(e) => handleUpdateFraudThreshold('locationCheck', e.target.checked)}
              />
              <span className="slider"></span>
            </label>
          </div>
          <p className="fraud-rule-desc">Triggers flag (+35 Risk Points) when transaction location differs from the immediate last transaction.</p>
        </div>

        {/* Learning Card */}
        <div style={{ background: 'rgba(99, 102, 241, 0.05)', border: '1px solid rgba(99, 102, 241, 0.15)', padding: '1rem', borderRadius: '8px', fontSize: '0.72rem', lineHeight: 1.45 }}>
          <p style={{ fontWeight: 600, color: 'white', marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <ShieldCheck size={14} style={{ color: 'var(--primary)' }} /> Mainframe Velocity Processing
          </p>
          <p style={{ color: 'var(--text-secondary)' }}>
            Real-time fraud checkers (like <span style={{ color: 'white', fontFamily: 'var(--font-mono)' }}>CCFRAD</span>) are designed for extreme speed (sub-10ms latency). They query indexes in DB2 to aggregate scores. If the risk score matches or exceeds 60, the transaction is immediately rejected without debiting the customer's limit.
          </p>
        </div>
      </div>
    </div>
  );
}
