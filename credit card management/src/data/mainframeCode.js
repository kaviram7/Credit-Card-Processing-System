export const MAINFRAME_CODE = {
  "ccvald.cbl": {
    language: "cobol",
    title: "Card Validation Program",
    description: "COBOL program simulating the validation of credit card parameters, including Luhn algorithm checksum, expiration date checks, and card status verification.",
    code: `       IDENTIFICATION DIVISION.
       PROGRAM-ID. CCVALD.
       AUTHOR. ANTIGRAVITY.
      *
       ENVIRONMENT DIVISION.
       CONFIGURATION SECTION.
      *
       DATA DIVISION.
       WORKING-STORAGE SECTION.
      *
      * CICS BMS Map Interface Areas
       01  VALD-MAP-RECORD.
           05  MAP-CARD-NUM   PIC X(16).
           05  MAP-EXP-MON    PIC X(2).
           05  MAP-EXP-YEAR   PIC X(2).
           05  MAP-CVV        PIC X(3).
           05  MAP-STATUS-MSG PIC X(40).
           05  MAP-RESULT     PIC X(8).
      *
      * Internal Working Variables for Luhn Check
       01  LUHN-VARIABLES.
           05  IDX            PIC 9(2) VALUE 0.
           05  DIGIT          PIC 9(1) VALUE 0.
           05  DOUBLED-DIGIT  PIC 9(2) VALUE 0.
           05  LUHN-SUM       PIC 9(3) VALUE 0.
           05  CHECKSUM-REM   PIC 9(1) VALUE 0.
      *
      * DB2 Variables (Simulated Host Structure)
           EXEC SQL INCLUDE SQLCA END-EXEC.
           EXEC SQL BEGIN DECLARE SECTION END-EXEC.
       01  DB-CARD-RECORD.
           05  DB-CARD-NUM    PIC X(16).
           05  DB-CARD-STATUS PIC X(10).
           05  DB-EXP-DATE    PIC X(4).
           05  DB-CVV-CODE    PIC X(3).
           EXEC SQL END DECLARE SECTION END-EXEC.
      *
       LINKAGE SECTION.
      *
       PROCEDURE DIVISION.
       0000-MAIN-PROCESSING.
      *    1. Receive data from CICS Terminal Screen
           EXEC CICS RECEIVE MAP('VALDMAP')
                             MAPSET('CCSET')
                             INTO(VALD-MAP-RECORD)
           END-EXEC.
           
           INITIALIZE LUHN-VARIABLES.
           MOVE "VALIDATING..." TO MAP-STATUS-MSG.
           
      *    2. Execute Luhn Algorithm Check
           PERFORM 1000-LUHN-CHECK.
           
           IF CHECKSUM-REM NOT = 0
               MOVE "INVALID CARD NUMBER (LUHN FAIL)" TO MAP-STATUS-MSG
               MOVE "DECLINED" TO MAP-RESULT
               PERFORM 9000-SEND-RESPONSE
           END-IF.
           
      *    3. Retrieve Card Status from DB2
           EXEC SQL
               SELECT CARD_NUM, CARD_STATUS, EXP_DATE, CVV_CODE
               INTO :DB-CARD-NUM, :DB-CARD-STATUS, 
                    :DB-EXP-DATE, :DB-CVV-CODE
               FROM CARD_TABLE
               WHERE CARD_NUM = :MAP-CARD-NUM
           END-EXEC.
           
           EVALUATE SQLCODE
               WHEN 0
      *            Card exists in DB2, verify details
                   PERFORM 2000-VERIFY-DETAILS
               WHEN 100
      *            Card not found
                   MOVE "CARD NOT FOUND IN DATABASE" TO MAP-STATUS-MSG
                   MOVE "DECLINED" TO MAP-RESULT
               WHEN OTHER
                   MOVE "DATABASE ERROR ENCOUNTERED" TO MAP-STATUS-MSG
                   MOVE "ERROR" TO MAP-RESULT
           END-EVALUATE.
           
           PERFORM 9000-SEND-RESPONSE.
           
       1000-LUHN-CHECK.
      *    Luhn Algorithm: Right-to-Left digit manipulation
           MOVE 0 TO LUHN-SUM.
           PERFORM VARYING IDX FROM 16 BY -1 UNTIL IDX < 1
               MOVE MAP-CARD-NUM(IDX:1) TO DIGIT
               IF FUNCTION MOD(IDX, 2) = 0
      *            Even index positions (alternate from right) are doubled
                   COMPUTE DOUBLED-DIGIT = DIGIT * 2
                   IF DOUBLED-DIGIT > 9
                       COMPUTE LUHN-SUM = LUHN-SUM + (DOUBLED-DIGIT - 9)
                   ELSE
                       COMPUTE LUHN-SUM = LUHN-SUM + DOUBLED-DIGIT
                   END-IF
               ELSE
      *            Odd index positions are added directly
                   COMPUTE LUHN-SUM = LUHN-SUM + DIGIT
               END-IF
           END-PERFORM.
           
           COMPUTE CHECKSUM-REM = FUNCTION MOD(LUHN-SUM, 10).
           
       2000-VERIFY-DETAILS.
           IF DB-CARD-STATUS = "BLOCKED" OR "INACTIVE"
               MOVE "CARD IS BLOCKED OR INACTIVE" TO MAP-STATUS-MSG
               MOVE "DECLINED" TO MAP-RESULT
               EXIT PERFORM
           END-IF.
           
           IF MAP-EXP-MON NOT = DB-EXP-DATE(1:2) OR
              MAP-EXP-YEAR NOT = DB-EXP-DATE(3:2)
               MOVE "EXPIRATION DATE MISMATCH" TO MAP-STATUS-MSG
               MOVE "DECLINED" TO MAP-RESULT
               EXIT PERFORM
           END-IF.
           
           IF MAP-CVV NOT = DB-CVV-CODE
               MOVE "CVV VERIFICATION FAILED" TO MAP-STATUS-MSG
               MOVE "DECLINED" TO MAP-RESULT
               EXIT PERFORM
           END-IF.
           
           MOVE "CARD VALIDATION SUCCESSFUL" TO MAP-STATUS-MSG.
           MOVE "APPROVED" TO MAP-RESULT.
           
       9000-SEND-RESPONSE.
      *    Send response back to CICS Terminal Map
           EXEC CICS SEND MAP('VALDMAP')
                           MAPSET('CCSET')
                           FROM(VALD-MAP-RECORD)
           END-EXEC.
           EXEC CICS RETURN END-EXEC.`,
    annotations: {
      "EXEC CICS RECEIVE MAP": "CICS command that pulls input data entered on the physical terminal screen (or simulated form) and maps it into the COBOL working-storage variable VALD-MAP-RECORD.",
      "PERFORM 1000-LUHN-CHECK": "COBOL procedure call to run the Luhn algorithm loop, validating whether the card number is mathematically valid.",
      "EXEC SQL SELECT": "Embedded SQL syntax. Instructs the DB2 database pre-compiler to query card records. Host variables (like :MAP-CARD-NUM) must be prefixed with a colon.",
      "SQLCODE": "A system status variable returned by DB2 after executing SQL. 0 = success, 100 = row not found (no match), and negative numbers indicate system errors.",
      "FUNCTION MOD": "COBOL intrinsic function to compute the modulo (remainder of division). Used here for alternate-digit doubling and checksum remainder validation.",
      "MAP-CARD-NUM(IDX:1)": "COBOL reference modification (substring slicing). Retrieves a single character from MAP-CARD-NUM at index IDX.",
      "EXEC CICS SEND MAP": "CICS command that outputs the updated program fields (e.g. approval status, error messages) back to the user's terminal screen.",
      "EXEC CICS RETURN": "CICS command that terminates the transaction program execution and yields control back to the CICS environment."
    }
  },
  "ccauth.cbl": {
    language: "cobol",
    title: "Transaction Authorization Program",
    description: "COBOL program representing core business logic for authorizing transactions. It checks credit limits, updates balances, and calls the fraud detection module.",
    code: `       IDENTIFICATION DIVISION.
       PROGRAM-ID. CCAUTH.
       AUTHOR. ANTIGRAVITY.
      *
       ENVIRONMENT DIVISION.
      *
       DATA DIVISION.
       WORKING-STORAGE SECTION.
      *
      * CICS BMS Map Interface Area for AUTH transaction
       01  AUTH-MAP-RECORD.
           05  MAP-CARD-NUM   PIC X(16).
           05  MAP-AMOUNT     PIC S9(7)V99 COMP-3.
           05  MAP-LOCATION   PIC X(20).
           05  MAP-MERCHANT   PIC X(20).
           05  MAP-STATUS-MSG PIC X(40).
           05  MAP-AUTH-CODE  PIC X(6).
           05  MAP-RESULT     PIC X(8).
      *
      * DB2 Variables (Host Fields)
           EXEC SQL BEGIN DECLARE SECTION END-EXEC.
       01  DB-CUSTOMER-RECORD.
           05  DB-CUST-ID     PIC X(10).
           05  DB-CREDIT-LIMIT PIC S9(7)V99 COMP-3.
           05  DB-BALANCE     PIC S9(7)V99 COMP-3.
           05  DB-CUST-STATUS PIC X(10).
       01  DB-TRANSACTION-RECORD.
           05  TX-ID          PIC X(12).
           05  TX-CARD-NUM    PIC X(16).
           05  TX-AMOUNT      PIC S9(7)V99 COMP-3.
           05  TX-LOCATION    PIC X(20).
           05  TX-STATUS      PIC X(8).
           05  TX-REASON      PIC X(30).
           EXEC SQL END DECLARE SECTION END-EXEC.
      *
      * Comm-Area for calling Fraud Detection Program
       01  FRAUD-COMMAREA.
           05  F-CARD-NUM     PIC X(16).
           05  F-AMOUNT       PIC S9(7)V99 COMP-3.
           05  F-LOCATION     PIC X(20).
           05  F-FRAUD-STATUS PIC X(10).
           05  F-RISK-SCORE   PIC 9(3).
           05  F-REASON       PIC X(30).
      *
       PROCEDURE DIVISION.
       0000-MAIN-PROCESSING.
      *    1. Receive data from terminal
           EXEC CICS RECEIVE MAP('AUTHMAP')
                             MAPSET('CCSET')
                             INTO(AUTH-MAP-RECORD)
           END-EXEC.
           
           MOVE "PROCESSING AUTH..." TO MAP-STATUS-MSG.
           
      *    2. Call Fraud Detection program (CCFRAD) via CICS LINK
           MOVE MAP-CARD-NUM TO F-CARD-NUM.
           MOVE MAP-AMOUNT   TO F-AMOUNT.
           MOVE MAP-LOCATION TO F-LOCATION.
           
           EXEC CICS LINK PROGRAM('CCFRAD')
                          COMMAREA(FRAUD-COMMAREA)
           END-EXEC.
           
           IF F-FRAUD-STATUS = "FRAUD"
               MOVE "DECLINED: FRAUD SUSPECTED" TO MAP-STATUS-MSG
               MOVE "DECLINED" TO MAP-RESULT
               MOVE "000000" TO MAP-AUTH-CODE
               PERFORM 8000-LOG-TRANSACTION
               PERFORM 9000-SEND-RESPONSE
           END-IF.
           
      *    3. DB2 Lookup: Check Customer Credit Limit and Balance
           EXEC SQL
               SELECT CUST_ID, CREDIT_LIMIT, BALANCE, CUST_STATUS
               INTO :DB-CUST-ID, :DB-CREDIT-LIMIT, :DB-BALANCE,
                    :DB-CUST-STATUS
               FROM CUSTOMER_TABLE
               WHERE CARD_NUM = :MAP-CARD-NUM
           END-EXEC.
           
           IF SQLCODE = 100
               MOVE "DECLINED: CUSTOMER NOT FOUND" TO MAP-STATUS-MSG
               MOVE "DECLINED" TO MAP-RESULT
               PERFORM 9000-SEND-RESPONSE
           END-IF.
           
      *    4. Perform Financial Authorization Rules
           IF DB-CUST-STATUS NOT = "ACTIVE"
               MOVE "DECLINED: ACCOUNT SUSPENDED" TO MAP-STATUS-MSG
               MOVE "DECLINED" TO MAP-RESULT
               PERFORM 8000-LOG-TRANSACTION
           ELSE
               IF (DB-BALANCE + MAP-AMOUNT) > DB-CREDIT-LIMIT
                   MOVE "DECLINED: INSUFFICIENT LIMIT" TO MAP-STATUS-MSG
                   MOVE "DECLINED" TO MAP-RESULT
                   PERFORM 8000-LOG-TRANSACTION
               ELSE
      *            Authorize transaction and update balance in DB2
                   ADD MAP-AMOUNT TO DB-BALANCE
                   EXEC SQL
                       UPDATE CUSTOMER_TABLE
                       SET BALANCE = :DB-BALANCE
                       WHERE CARD_NUM = :MAP-CARD-NUM
                   END-EXEC
                   
                   IF SQLCODE = 0
                       MOVE "TRANSACTION APPROVED" TO MAP-STATUS-MSG
                       MOVE "APPROVED" TO MAP-RESULT
                       MOVE "A84291" TO MAP-AUTH-CODE
                       PERFORM 8000-LOG-TRANSACTION
                   ELSE
                       MOVE "DECLINED: DB UPDATE ERROR" TO MAP-STATUS-MSG
                       MOVE "DECLINED" TO MAP-RESULT
                   END-IF
               END-IF
           END-IF.
           
           PERFORM 9000-SEND-RESPONSE.
           
       8000-LOG-TRANSACTION.
      *    Write transaction log to DB2 TRANSACTION_TABLE
           MOVE MAP-CARD-NUM TO TX-CARD-NUM.
           MOVE MAP-AMOUNT   TO TX-AMOUNT.
           MOVE MAP-LOCATION TO TX-LOCATION.
           MOVE MAP-RESULT   TO TX-STATUS.
           MOVE MAP-STATUS-MSG TO TX-REASON.
           
           EXEC SQL
               INSERT INTO TRANSACTION_TABLE
               (CARD_NUM, AMOUNT, TX_LOCATION, TX_STATUS, REASON)
               VALUES (:TX-CARD-NUM, :TX-AMOUNT, :TX-LOCATION,
                       :TX-STATUS, :TX-REASON)
           END-EXEC.
           
       9000-SEND-RESPONSE.
           EXEC CICS SEND MAP('AUTHMAP')
                           MAPSET('CCSET')
                           FROM(AUTH-MAP-RECORD)
           END-EXEC.
           EXEC CICS RETURN END-EXEC.`,
    annotations: {
      "PIC S9(7)V99 COMP-3": "A signed packed decimal format matching DB2 double-precision numeric types. Saves memory and ensures exact rounding for currency computations.",
      "EXEC CICS LINK PROGRAM": "CICS equivalent of a remote procedure call. This suspends CCAUTH and executes CCFRAD, passing it data via COMMAREA.",
      "COMMAREA": "A memory region (Communication Area) used in CICS to pass state between different execution modules.",
      "UPDATE CUSTOMER_TABLE": "Updates DB2 database records with the new card balance post-authorization, implementing transactional consistency.",
      "INSERT INTO TRANSACTION_TABLE": "Executes DB2 insert to persist the record of this transaction (audit history/log).",
      "ADD MAP-AMOUNT TO DB-BALANCE": "Standard COBOL arithmetic command. Increments the customer's current balance by the new purchase amount."
    }
  },
  "ccfrad.cbl": {
    language: "cobol",
    title: "Fraud Rules Evaluator Program",
    description: "COBOL utility sub-program evaluated during authorization. Compares incoming transaction parameters against velocity limits and geographic rules.",
    code: `       IDENTIFICATION DIVISION.
       PROGRAM-ID. CCFRAD.
       AUTHOR. ANTIGRAVITY.
      *
       ENVIRONMENT DIVISION.
      *
       DATA DIVISION.
       WORKING-STORAGE SECTION.
      *
      * DB2 Fields for Fraud Queries
           EXEC SQL BEGIN DECLARE SECTION END-EXEC.
       01  DB-LAST-TX.
           05  LAST-TX-TIME    PIC X(26).
           05  LAST-TX-LOC     PIC X(20).
           05  LAST-TX-AMOUNT  PIC S9(7)V99 COMP-3.
       01  TX-COUNT-10M        PIC 9(4) VALUE 0.
           EXEC SQL END DECLARE SECTION END-EXEC.
      *
      * Dynamic Thresholds
       01  FRAUD-THRESHOLDS.
           05  LIMIT-SINGLE-AMT PIC 9(5) VALUE 5000.
           05  LIMIT-VELOCITY   PIC 9(2) VALUE 5.
      *
       LINKAGE SECTION.
      * CICS COMMAREA structure matching the calling program
       01  DFHCOMMAREA.
           05  LK-CARD-NUM     PIC X(16).
           05  LK-AMOUNT       PIC S9(7)V99 COMP-3.
           05  LK-LOCATION     PIC X(20).
           05  LK-FRAUD-STATUS PIC X(10).
           05  LK-RISK-SCORE   PIC 9(3).
           05  LK-REASON       PIC X(30).
      *
       PROCEDURE DIVISION.
       0000-MAIN-FRAUD-EVAL.
           MOVE "SAFE" TO LK-FRAUD-STATUS.
           MOVE 0 TO LK-RISK-SCORE.
           MOVE SPACES TO LK-REASON.
           
      *    RULE 1: High Transaction Amount Check
           IF LK-AMOUNT > LIMIT-SINGLE-AMT
               ADD 40 TO LK-RISK-SCORE
               MOVE "HIGH SINGLE TRANSACTION AMT" TO LK-REASON
           END-IF.
           
      *    RULE 2: Velocity Check (Transactions in last 10 minutes)
           EXEC SQL
               SELECT COUNT(*)
               INTO :TX-COUNT-10M
               FROM TRANSACTION_TABLE
               WHERE CARD_NUM = :LK-CARD-NUM
                 AND TIMESTAMPDIFF(4, CHAR(CURRENT TIMESTAMP - TX_TIME)) < 10
           END-EXEC.
           
           IF SQLCODE = 0 AND TX-COUNT-10M >= LIMIT-VELOCITY
               ADD 50 TO LK-RISK-SCORE
               MOVE "VELOCITY TRIGGER EXCEEDED" TO LK-REASON
           END-IF.
           
      *    RULE 3: Location Variance Check (Impossible Travel Speed)
           EXEC SQL
               SELECT TOP 1 TX_LOCATION, TX_TIME
               INTO :LAST-TX-LOC, :LAST-TX-TIME
               FROM TRANSACTION_TABLE
               WHERE CARD_NUM = :LK-CARD-NUM
                 AND TX_STATUS = 'APPROVED'
               ORDER BY TX_TIME DESC
           END-EXEC.
           
           IF SQLCODE = 0 AND LAST-TX-LOC NOT = LK-LOCATION
      *        In a real mainframe, we check travel speed. Here we flag location shift.
               ADD 35 TO LK-RISK-SCORE
               IF LK-REASON = SPACES
                   MOVE "LOCATION VELOCITY SHIFT" TO LK-REASON
               END-IF
           END-IF.
           
      *    Decide status based on aggregated Risk Score
           IF LK-RISK-SCORE >= 60
               MOVE "FRAUD" TO LK-FRAUD-STATUS
           ELSE
               IF LK-RISK-SCORE >= 30
                   MOVE "SUSPICIOUS" TO LK-FRAUD-STATUS
               END-IF
           END-IF.
           
           EXEC CICS RETURN END-EXEC.`,
    annotations: {
      "LINKAGE SECTION": "COBOL section defining structure of memory blocks passed to this program by external callers (CCAUTH). Accesses memory mapped via the CICS COMMAREA.",
      "DFHCOMMAREA": "A pre-defined keyword representing the actual CICS communication area buffer mapped directly to the Linkage Section structure.",
      "CURRENT TIMESTAMP": "DB2 special register representing the system's current database clock time down to microseconds.",
      "LK-RISK-SCORE": "A scoring variable inside the COMMAREA. Incremented by various business rule triggers to flag suspicious transactions.",
      "TIMESTAMPDIFF": "DB2 function calculating differences between timestamp values. Used to enforce velocity limits (e.g. max transactions in 10 minutes)."
    }
  },
  "mapvald.bms": {
    language: "bms",
    title: "CICS BMS Map (Validation Screen)",
    description: "CICS Basic Mapping Support (BMS) script defining the physical UI layout of fields, colors, attributes, and cursor positions on a 3270 Terminal screen.",
    code: `CCSET    DFHMSD TYPE=&SYSPARM,MODE=INOUT,LANG=COBOL,                       *
               CTRL=FREEKB,STORAGE=AUTO
* Define Card Validation Screen Layout
VALDMAP  DFHMDI SIZE=(24,80),LINE=1,COLUMN=1
*
         DFHMDF POS=(1,26),ATTRB=PROT,COLOR=GREEN,                         *
               INITIAL='CREDIT CARD PROCESSING SYSTEM'
         DFHMDF POS=(2,32),ATTRB=PROT,COLOR=GREEN,                         *
               INITIAL='CICS TRANS: VALD'
*
         DFHMDF POS=(5,10),ATTRB=PROT,COLOR=NEUTRAL,                       *
               INITIAL='CARD NUMBER:'
CARDNUM  DFHMDF POS=(5,23),LENGTH=16,ATTRB=UNPROT,COLOR=GREEN
*
         DFHMDF POS=(7,10),ATTRB=PROT,COLOR=NEUTRAL,                       *
               INITIAL='EXP MON (MM):'
EXPMON   DFHMDF POS=(7,23),LENGTH=2,ATTRB=UNPROT,COLOR=GREEN
*
         DFHMDF POS=(7,28),ATTRB=PROT,COLOR=NEUTRAL,                       *
               INITIAL='EXP YEAR (YY):'
EXPYR    DFHMDF POS=(7,42),LENGTH=2,ATTRB=UNPROT,COLOR=GREEN
*
         DFHMDF POS=(9,10),ATTRB=PROT,COLOR=NEUTRAL,                       *
               INITIAL='CVV SECURITY:'
CVVFLD   DFHMDF POS=(9,23),LENGTH=3,ATTRB=UNPROT,COLOR=GREEN
*
         DFHMDF POS=(12,10),ATTRB=PROT,COLOR=BLUE,                         *
               INITIAL='VALIDATION RESULT:'
RESULT   DFHMDF POS=(12,30),LENGTH=8,ATTRB=PROT,COLOR=YELLOW
*
         DFHMDF POS=(14,10),ATTRB=PROT,COLOR=BLUE,                         *
               INITIAL='STATUS MESSAGE:'
STATUS   DFHMDF POS=(14,27),LENGTH=40,ATTRB=PROT,COLOR=YELLOW
*
         DFHMDF POS=(22,5),ATTRB=PROT,COLOR=BLUE,                          *
               INITIAL='ENTER=SUBMIT   F3=EXIT   F12=CLEAR'
         DFHMSD TYPE=FINAL
         END`,
    annotations: {
      "DFHMSD": "Macro defining the start of a CICS Mapset. Specifies parameters like output mode (INOUT) and language interface (COBOL).",
      "DFHMDI": "Macro defining an individual map screen within a Mapset. Specifies terminal size dimensions (usually 24 rows by 80 columns).",
      "DFHMDF": "Macro defining specific text blocks or dynamic field bindings inside the screen. Includes screen offsets, size lengths, text formatting, and screen colors.",
      "ATTRB=UNPROT": "Unprotected field attribute. Tells the 3270 screen that the user is allowed to type text into this field position.",
      "ATTRB=PROT": "Protected field attribute. Marks the field read-only, preventing users from altering system labels, results, or messages."
    }
  },
  "mapauth.bms": {
    language: "bms",
    title: "CICS BMS Map (Authorization Screen)",
    description: "CICS Basic Mapping Support (BMS) script defining the physical layout of the transaction authorization screen on a 3270 Terminal.",
    code: `CCSET    DFHMSD TYPE=&SYSPARM,MODE=INOUT,LANG=COBOL,                       *
               CTRL=FREEKB,STORAGE=AUTO
* Define Transaction Authorization Screen Layout
AUTHMAP  DFHMDI SIZE=(24,80),LINE=1,COLUMN=1
*
         DFHMDF POS=(1,26),ATTRB=PROT,COLOR=GREEN,                         *
               INITIAL='CREDIT CARD PROCESSING SYSTEM'
         DFHMDF POS=(2,32),ATTRB=PROT,COLOR=GREEN,                         *
               INITIAL='CICS TRANS: AUTH'
*
         DFHMDF POS=(5,10),ATTRB=PROT,COLOR=NEUTRAL,                       *
               INITIAL='CARD NUMBER:'
CARDNUM  DFHMDF POS=(5,23),LENGTH=16,ATTRB=UNPROT,COLOR=GREEN
*
         DFHMDF POS=(7,10),ATTRB=PROT,COLOR=NEUTRAL,                       *
               INITIAL='AMOUNT ($):'
AMOUNT   DFHMDF POS=(7,23),LENGTH=9,ATTRB=UNPROT,COLOR=GREEN
*
         DFHMDF POS=(9,10),ATTRB=PROT,COLOR=NEUTRAL,                       *
               INITIAL='LOCATION:'
LOC      DFHMDF POS=(9,23),LENGTH=20,ATTRB=UNPROT,COLOR=GREEN
*
         DFHMDF POS=(11,10),ATTRB=PROT,COLOR=NEUTRAL,                      *
               INITIAL='MERCHANT:'
MERCH    DFHMDF POS=(11,23),LENGTH=20,ATTRB=UNPROT,COLOR=GREEN
*
         DFHMDF POS=(14,10),ATTRB=PROT,COLOR=BLUE,                         *
               INITIAL='AUTH CODE:'
AUTHCD   DFHMDF POS=(14,23),LENGTH=6,ATTRB=PROT,COLOR=YELLOW
*
         DFHMDF POS=(15,10),ATTRB=PROT,COLOR=BLUE,                         *
               INITIAL='STATUS:'
RESULT   DFHMDF POS=(15,23),LENGTH=8,ATTRB=PROT,COLOR=YELLOW
*
         DFHMDF POS=(17,10),ATTRB=PROT,COLOR=BLUE,                         *
               INITIAL='MESSAGE:'
STATUS   DFHMDF POS=(17,23),LENGTH=40,ATTRB=PROT,COLOR=YELLOW
*
         DFHMDF POS=(22,5),ATTRB=PROT,COLOR=BLUE,                          *
               INITIAL='ENTER=SUBMIT   F3=EXIT   F12=CLEAR'
         DFHMSD TYPE=FINAL
         END`,
    annotations: {
      "COLOR=YELLOW": "Specifies that the CICS terminal displays the text in yellow color, typically used for variable outputs or data values.",
      "LENGTH=16": "Specifies the physical length of input memory allowed on terminal screens. Restricts card number input to exactly 16 characters.",
      "CTRL=FREEKB": "Controls keyboard buffer settings. Frees (unlocks) the terminal keyboard after sending messages to prevent input lockouts."
    }
  },
  "db2schema.sql": {
    language: "sql",
    title: "DB2 Database Schema (DDL)",
    description: "DB2 Structured Query Language (SQL) script detailing the tables, types, indexing, and credit constraints created for card transaction processing.",
    code: `-- DB2 DDL definitions for Credit Card Management Database

-- Customer credit account parameters
CREATE TABLE CUSTOMER_TABLE (
    CUST_ID         CHAR(10)      NOT NULL,
    CARD_NUM        CHAR(16)      NOT NULL,
    CREDIT_LIMIT    DECIMAL(9,2)  NOT NULL DEFAULT 5000.00,
    BALANCE         DECIMAL(9,2)  NOT NULL DEFAULT 0.00,
    CUST_STATUS     VARCHAR(10)   NOT NULL CHECK (CUST_STATUS IN ('ACTIVE', 'SUSPENDED', 'CLOSED')),
    PRIMARY KEY (CARD_NUM)
);

-- Card validation credentials
CREATE TABLE CARD_TABLE (
    CARD_NUM        CHAR(16)      NOT NULL REFERENCES CUSTOMER_TABLE(CARD_NUM),
    CVV_CODE        CHAR(3)       NOT NULL,
    EXP_DATE        CHAR(4)       NOT NULL, -- Formatted MMYY
    CARD_STATUS     VARCHAR(10)   NOT NULL CHECK (CARD_STATUS IN ('ACTIVE', 'INACTIVE', 'BLOCKED')),
    PRIMARY KEY (CARD_NUM)
);

-- Transaction history audit log
CREATE TABLE TRANSACTION_TABLE (
    TX_ID           BIGINT        NOT NULL GENERATED ALWAYS AS IDENTITY,
    CARD_NUM        CHAR(16)      NOT NULL,
    TX_TIME         TIMESTAMP     NOT NULL DEFAULT CURRENT TIMESTAMP,
    AMOUNT          DECIMAL(9,2)  NOT NULL,
    TX_LOCATION     VARCHAR(20)   NOT NULL,
    TX_STATUS       VARCHAR(8)    NOT NULL CHECK (TX_STATUS IN ('APPROVED', 'DECLINED', 'ERROR')),
    REASON          VARCHAR(30),
    PRIMARY KEY (TX_ID)
);

-- Performance Indices for fast queries in online transaction processing (OLTP)
CREATE INDEX IDX_CUSTOMER_CARD ON CUSTOMER_TABLE(CARD_NUM);
CREATE INDEX IDX_TX_CARD_TIME ON TRANSACTION_TABLE(CARD_NUM, TX_TIME DESC);
`,
    annotations: {
      "DECIMAL(9,2)": "Fixed-point numeric definition with 9 digits total and 2 decimal points. Perfect format for currency to prevent float rounding anomalies.",
      "GENERATED ALWAYS AS IDENTITY": "DB2 database feature that automatically increments values (auto-increment equivalent). Perfect for generating sequential transaction IDs.",
      "CURRENT TIMESTAMP": "Database system clock value capturing current transaction processing times automatically.",
      "PRIMARY KEY": "Ensures unique index lookups and speeds up queries for individual card accounts during sub-second authorizations."
    }
  }
};
