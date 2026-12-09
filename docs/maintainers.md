# Maintainer guide

- Label and triage issues. Route personal material, editorial submissions and vulnerability reports to the private contact path.
- Review repository proposals at the stated commit and verify attribution, rights, findings and limits. Promote only through the editorial queue.
- Review package updates for license, security and behavior. Keep the lockfile current and require a passing build and review before merge.
- Check external references when updating documentation. Record corrections and their revision. Separate release notes from internal evidence.
- Release only a checked source snapshot. Run build, tests, smoke, secret scans and a fresh clone. Never include a production data store, private log, external code copy or deployment settings without a separate scope and review.
- Keep CI read-only for pull requests. Code scanning uploads findings from trusted default-branch runs. No workflow deploys the hosted website.
