Do a security review of this repository. Focus on: injection (SQL/NoSQL/command),
broken access control (can user A change user B's data?), authentication and password storage,
XSS, secrets in code or git history, CORS, missing input validation, verbose error messages.
For each finding give: file:line, severity, how an attacker would exploit it, and a fix.
Do not change any code yet.