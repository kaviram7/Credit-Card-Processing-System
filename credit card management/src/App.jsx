import React, { useState, useEffect } from 'react';
import { Terminal, Database, FileCode, MonitorPlay, AlertTriangle, ShieldCheck, Activity } from 'lucide-react';
import Terminal3270 from './components/Terminal3270';
import Dashboard from './components/Dashboard';
import CodeInspector from './components/CodeInspector';
import { getDbState, initDb } from './utils/mainframeSim';

const INITIAL_LOGS = [
  { type: 'cics', message: "DFHAC2001: CICS COBOL CONTROLLER INITIALIZED SUCCESSFULLY (CICS TS 5.6)", timestamp: new Date(Date.now() - 3000).toISOString() },
  { type: 'db2', message: "DSNY001I: DB2 SUBSYSTEM 'DB2G' CONNECTION ESTABLISHED", timestamp: new Date(Date.now() - 2500).toISOString() },
  { type: 'cobol', message: "IGZ0099I: COBOL PROGRAM RUNTIME COMPILER INITIALIZED", timestamp: new Date(Date.now() - 2000).toISOString() },
  { type: 'cics', message: "CICS TRANSACTION MONITOR: ACTIVE (LISTENING ON PORT 3270)", timestamp: new Date(Date.now() - 1000).toISOString() }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('TERMINAL'); // TERMINAL, DASHBOARD, CODE
  const [dbState, setDbState] = useState({ customers: [], cards: [], transactions: [], fraudRules: {} });
  const [logs, setLogs] = useState(INITIAL_LOGS);
  const [highlightedLines, setHighlightedLines] = useState({ "ccvald.cbl": [], "ccauth.cbl": [], "ccfrad.cbl": [], "mapvald.bms": [], "mapauth.bms": [], "db2schema.sql": [] });
  const [pipelineNode, setPipelineNode] = useState(null);
  const [activeFile, setActiveFile] = useState('ccvald.cbl');

  // Load database on mount
  useEffect(() => {
    initDb();
    setDbState(getDbState());
  }, []);

  const addLogs = (newLogs) => {
    const formattedLogs = newLogs.map(log => ({
      ...log,
      timestamp: new Date().toISOString()
    }));
    setLogs(prev => [...prev, ...formattedLogs]);
  };

  const handleTransactionCompleted = () => {
    // When a transaction completes, we want to auto-detect what program was run
    // and highlight/open it in the Code Inspector if the user decides to switch.
    // For example, if we ran a validation, ccvald.cbl was the main program.
    // If we ran an authorization, ccauth.cbl was the main program.
    const lastLog = logs[logs.length - 1];
    if (highlightedLines["ccauth.cbl"] && highlightedLines["ccauth.cbl"].length > 0) {
      setActiveFile("ccauth.cbl");
    } else if (highlightedLines["ccvald.cbl"] && highlightedLines["ccvald.cbl"].length > 0) {
      setActiveFile("ccvald.cbl");
    }
  };

  return (
    <div className="app-container">
      {/* App Header */}
      <header className="app-header">
        <div className="header-title-section">
          <span className="mainframe-badge">z/OS Mainframe</span>
          <div>
            <h1>Credit Card Processing System</h1>
            <p>Simulating Real-Time Online Transaction Processing (OLTP)</p>
          </div>
        </div>

        <div className="header-stats">
          <div className="stat-item">
            <span className="stat-label">CICS Status</span>
            <span className="stat-value active">ACTIVE</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">DB2 Connection</span>
            <span className="stat-value active">CONNECTED</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Transactions Run</span>
            <span className="stat-value" style={{ color: 'white' }}>{dbState.transactions.length}</span>
          </div>
        </div>
      </header>

      {/* Navigation tabs */}
      <nav className="nav-tabs">
        <button 
          className={`nav-tab ${activeTab === 'TERMINAL' ? 'active' : ''}`}
          onClick={() => setActiveTab('TERMINAL')}
        >
          <Terminal size={16} />
          CICS 3270 Terminal
        </button>
        <button 
          className={`nav-tab ${activeTab === 'DASHBOARD' ? 'active' : ''}`}
          onClick={() => setActiveTab('DASHBOARD')}
        >
          <Database size={16} />
          DB2 Dashboard
        </button>
        <button 
          className={`nav-tab ${activeTab === 'CODE' ? 'active' : ''}`}
          onClick={() => setActiveTab('CODE')}
        >
          <FileCode size={16} />
          Mainframe Source Inspector
        </button>
      </nav>

      {/* Main Tab content container */}
      <main className="view-container">
        {activeTab === 'TERMINAL' && (
          <div className="terminal-view-layout">
            {/* Terminal screen emulator */}
            <Terminal3270 
              dbState={dbState}
              setDbState={setDbState}
              addLogs={addLogs}
              setHighlightedLines={setHighlightedLines}
              setPipelineNode={setPipelineNode}
              onTransactionCompleted={handleTransactionCompleted}
            />

            {/* Logs monitor side column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="log-monitor-panel">
                <div className="panel-header">
                  <span className="panel-title">
                    <Activity size={16} /> Mainframe Trace Stream
                  </span>
                  <button 
                    className="nav-tab" 
                    onClick={() => setLogs([])}
                    style={{ fontSize: '0.65rem', padding: '0.2rem 0.5rem', border: '1px solid var(--border-color)', borderRadius: '4px' }}
                  >
                    Clear Console
                  </button>
                </div>
                <div className="log-stream">
                  {logs.slice().reverse().map((log, idx) => (
                    <div key={idx} className="log-entry">
                      <div className="log-meta">
                        <span className={`log-badge ${log.type}`}>
                          {log.type}
                        </span>
                        <span className="log-timestamp">
                          {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : ''}
                        </span>
                      </div>
                      <span className="log-message">{log.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'DASHBOARD' && (
          <Dashboard 
            dbState={dbState}
            setDbState={setDbState}
            pipelineNode={pipelineNode}
          />
        )}

        {activeTab === 'CODE' && (
          <CodeInspector 
            activeFile={activeFile}
            setActiveFile={setActiveFile}
            highlightedLines={highlightedLines}
          />
        )}
      </main>
    </div>
  );
}
