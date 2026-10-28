# Release Checklist

Use this checklist for merges to `main` and production releases.

- [ ] Branch is up to date with `main`
- [ ] No uncommitted files
- [ ] No debug/test-only public routes
- [ ] No hardcoded production credentials or API hosts
- [ ] Django migration drift check passes
- [ ] Django deploy check passes
- [ ] Backend tests pass
- [ ] Frontend lint and build pass
- [ ] Admin dependency audit and build pass
- [ ] Docker images build
- [ ] Full production Compose stack becomes healthy
- [ ] HTTP smoke checks pass
- [ ] Playwright browser smoke checks pass
- [ ] Production env values reviewed
- [ ] Database backup/rollback point recorded
- [ ] Reverse proxy and TLS configuration reviewed
- [ ] Live SMS/payment credentials are enabled only when intended
