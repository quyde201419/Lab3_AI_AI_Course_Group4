---
description: Run the test suite, fix failures in source code (never in tests), repeat up to 3 times
argument-hint: [optional test file or pattern]
allowed-tools: Bash(npm test *) Bash(npx vitest run *) Read Grep Glob Edit
---
Run `npm test $ARGUMENTS` (for a single server file use `npx vitest run <file>` inside `server/`).

If all tests pass, reply with a one-line summary and stop.

If tests fail:
1. Summarise each failure in one line (test name -> reason).
2. Fix the SOURCE code in server/src or client/src. Do NOT edit anything under
   server/tests/, e2e/ or any *.test.ts(x) file. If you believe a test is wrong, stop and explain why.
3. Run the tests again. Repeat at most 3 times.

Finish with: a table of failures and fixes, the files you changed, and anything you could not fix.
