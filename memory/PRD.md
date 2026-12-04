# PB Testing Centre Module — PRD
Original request: a standalone, reusable React+TS Application Testing Centre module that is independent of the demo app. Phase 1 only. Frontend only. The only runtime deps are react and react-dom. Do not deploy.
Implemented (2026-12): Phase 1 in /app/testing-centre. Module in src/modules/testing-centre, demo in src/demo (10 simulated scenarios), 35 vitest tests passing, tsc clean.
Approval corrections applied: TestEnvironmentInfo array; strict success guard (empty suite never passes); deny-by-default permissions plus callback presence; rejected callbacks handled; run identity (app/working-copy/revision); manual vs automated separation; non-mutating dependency utilities; plain-text evidence; scoped CSS and useId.
Backlog: Phase 2 (host wiring, permission mapping, translations), Phase 3 (run comparison, PDF export via host).
