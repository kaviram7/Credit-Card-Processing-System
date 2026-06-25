import React, { useState, useEffect, useRef } from 'react';
import { FileCode, FileText, Database, HelpCircle, Play } from 'lucide-react';
import { MAINFRAME_CODE } from '../data/mainframeCode';

export default function CodeInspector({ activeFile, setActiveFile, highlightedLines = {} }) {
  const [hoveredTerm, setHoveredTerm] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);
  const activeLineRef = useRef(null);

  const files = [
    { name: "ccvald.cbl", icon: FileCode, type: "cbl-icon", label: "COBOL Card Valid" },
    { name: "ccauth.cbl", icon: FileCode, type: "cbl-icon", label: "COBOL Auth Engine" },
    { name: "ccfrad.cbl", icon: FileCode, type: "cbl-icon", label: "COBOL Fraud Check" },
    { name: "mapvald.bms", icon: FileText, type: "bms-icon", label: "CICS Validation Screen" },
    { name: "mapauth.bms", icon: FileText, type: "bms-icon", label: "CICS Auth Screen" },
    { name: "db2schema.sql", icon: Database, type: "sql-icon", label: "DB2 SQL DDL" }
  ];

  const currentFile = MAINFRAME_CODE[activeFile];
  const fileHighlights = highlightedLines[activeFile] || [];

  // Scroll to first highlighted line if available
  useEffect(() => {
    if (fileHighlights.length > 0 && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeFile, fileHighlights.length]);

  const handleMouseMove = (e) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setTooltipPos({
        x: e.clientX - rect.left + 15,
        y: e.clientY - rect.top + 15
      });
    }
  };

  // Syntax highlighting + Annotation wrapping helper
  const renderLineContent = (lineText, annotations) => {
    // 1. Check for comments
    const trimmed = lineText.trim();
    if (lineText.startsWith('      *') || lineText.startsWith('*') || trimmed.startsWith('--')) {
      return <span className="syntax-comment">{lineText}</span>;
    }

    let elements = [];
    let remainingText = lineText;
    let index = 0;

    // Build a regex of terms we want to annotate
    const annotationTerms = Object.keys(annotations || {});
    
    // Sort terms by length descending to match longest phrases first
    annotationTerms.sort((a, b) => b.length - a.length);

    if (annotationTerms.length === 0) {
      return highlightSyntax(lineText);
    }

    // Escape special regex chars
    const pattern = annotationTerms.map(term => term.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')).join('|');
    const regex = new RegExp(`(${pattern})`, 'g');

    const parts = lineText.split(regex);

    return parts.map((part, i) => {
      if (annotations[part]) {
        return (
          <span 
            key={i} 
            className="annotated-text"
            onMouseEnter={(e) => {
              setHoveredTerm({ term: part, definition: annotations[part] });
              handleMouseMove(e);
            }}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoveredTerm(null)}
          >
            {highlightSyntax(part)}
          </span>
        );
      }
      return <span key={i}>{highlightSyntax(part)}</span>;
    });
  };

  const highlightSyntax = (text) => {
    // Simple parser for styling COBOL/CICS/SQL keywords
    const cobolKeywords = [
      'IDENTIFICATION DIVISION', 'ENVIRONMENT DIVISION', 'DATA DIVISION', 'PROCEDURE DIVISION',
      'WORKING-STORAGE SECTION', 'LINKAGE SECTION', 'PROGRAM-ID', 'AUTHOR', 'CONFIGURATION SECTION',
      'MOVE', 'TO', 'IF', 'ELSE', 'END-IF', 'PERFORM', 'VARYING', 'UNTIL', 'EVALUATE', 'WHEN',
      'END-EVALUATE', 'COMPUTE', 'INITIALIZE', 'ADD', 'EXIT', 'BY', 'FROM', 'OR', 'AND', 'NOT',
      'INTO', 'WHERE', 'VALUES', 'INSERT', 'UPDATE', 'SET', 'SELECT', 'DELETE'
    ];

    const cicsKeywords = [
      'EXEC CICS', 'END-EXEC', 'RECEIVE MAP', 'SEND MAP', 'RETURN', 'LINK PROGRAM', 'COMMAREA', 'MAPSET', 'MAP'
    ];

    const sqlKeywords = [
      'EXEC SQL', 'CREATE TABLE', 'NOT NULL', 'PRIMARY KEY', 'REFERENCES', 'DEFAULT', 'CHECK', 'IN',
      'BIGINT', 'CHAR', 'VARCHAR', 'DECIMAL', 'TIMESTAMP', 'GENERATED ALWAYS AS IDENTITY', 'CREATE INDEX', 'ON'
    ];

    let processedText = text;
    
    // Regex matches
    // 1. CICS keywords
    cicsKeywords.forEach(kw => {
      const regex = new RegExp(`\\b${kw}\\b`, 'gi');
      processedText = processedText.replace(regex, `<span class="syntax-cics">${kw}</span>`);
    });

    // 2. SQL keywords
    sqlKeywords.forEach(kw => {
      const regex = new RegExp(`\\b${kw}\\b`, 'gi');
      processedText = processedText.replace(regex, `<span class="syntax-sql">${kw}</span>`);
    });

    // 3. COBOL keywords
    cobolKeywords.forEach(kw => {
      const regex = new RegExp(`\\b${kw}\\b`, 'g'); // Case sensitive for standard COBOL caps
      processedText = processedText.replace(regex, `<span class="syntax-keyword">${kw}</span>`);
    });

    // 4. PIC clauses
    processedText = processedText.replace(/(\bPIC\b\s+[^.\s]+)/g, '<span class="syntax-literal">$1</span>');

    // Return as danger html safely since it is local static code strings
    return <span dangerouslySetInnerHTML={{ __html: processedText }} />;
  };

  const lines = currentFile.code.split('\n');

  return (
    <div className="code-inspector-layout" ref={containerRef}>
      {/* File Tree Panel */}
      <div className="file-tree-card">
        <h3 className="panel-title" style={{ fontSize: '0.85rem' }}>
          <FileCode size={16} /> Source Workspace
        </h3>
        <div className="tree-list">
          {files.map(file => {
            const Icon = file.icon;
            return (
              <button
                key={file.name}
                className={`tree-node ${file.type} ${activeFile === file.name ? 'active' : ''}`}
                onClick={() => setActiveFile(file.name)}
              >
                <Icon size={14} />
                <span>{file.label}</span>
                {highlightedLines[file.name] && highlightedLines[file.name].length > 0 && (
                  <span className="pulse-circle" style={{ position: 'relative', width: '6px', height: '6px', marginLeft: 'auto' }} />
                )}
              </button>
            );
          })}
        </div>
        
        {/* Code Legend */}
        <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
          <p style={{ fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Legend:</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span style={{ width: '8px', height: '8px', background: 'var(--primary)', borderRadius: '2px' }}></span>
              <span>Running Instruction</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span style={{ borderBottom: '1px dotted var(--primary)', padding: '0 4px', fontSize: '0.7rem' }}>keyword</span>
              <span>Hover for Info Tooltip</span>
            </div>
          </div>
        </div>
      </div>

      {/* Editor Panel */}
      <div className="code-editor-card">
        <div className="editor-header">
          <div className="editor-filename">
            <FileCode size={16} style={{ color: 'var(--primary)' }} />
            <span>{activeFile}</span>
            <span className="mainframe-badge" style={{ background: '#1f2937', color: 'var(--text-secondary)', boxShadow: 'none', padding: '0.1rem 0.4rem', fontSize: '0.65rem' }}>
              {currentFile.language.toUpperCase()}
            </span>
          </div>
          {fileHighlights.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.7rem', color: 'var(--success)', fontWeight: 500 }}>
              <span className="pulse-circle" style={{ position: 'relative', width: '6px', height: '6px' }} />
              Active in Execution Trace
            </div>
          )}
        </div>
        <div className="editor-desc">
          <strong>{currentFile.title}:</strong> {currentFile.description}
        </div>
        
        <div className="code-viewer-container">
          {lines.map((line, idx) => {
            const lineNum = idx + 1;
            const isHighlighted = fileHighlights.includes(lineNum);
            
            return (
              <div 
                key={idx} 
                className={`code-line ${isHighlighted ? 'highlighted' : ''}`}
                ref={isHighlighted && fileHighlights[0] === lineNum ? activeLineRef : null}
              >
                <span className="line-number">{lineNum}</span>
                <span className="line-content">
                  {renderLineContent(line, currentFile.annotations)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Floating Info Tooltip */}
      {hoveredTerm && (
        <div 
          style={{
            position: 'absolute',
            left: `${tooltipPos.x}px`,
            top: `${tooltipPos.y}px`,
            background: '#1F2937',
            border: '1px solid rgba(99, 102, 241, 0.4)',
            padding: '0.6rem 0.85rem',
            borderRadius: '6px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
            zIndex: 100,
            maxWidth: '300px',
            pointerEvents: 'none',
            fontSize: '0.75rem',
            lineHeight: 1.4,
            animation: 'fadeIn 0.1s ease-out'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600, color: 'var(--primary)', marginBottom: '0.25rem', textTransform: 'uppercase', fontSize: '0.65rem' }}>
            <HelpCircle size={12} /> Mainframe Syntax Explanation
          </div>
          <div style={{ fontWeight: 600, color: '#FFFFFF', marginBottom: '0.2rem', fontFamily: 'var(--font-mono)' }}>{hoveredTerm.term}</div>
          <div style={{ color: 'var(--text-secondary)' }}>{hoveredTerm.definition}</div>
        </div>
      )}
    </div>
  );
}
