# Enhanced README Intro Section

Add this at the top of README.md after the title:

```markdown
> **Autonomous procurement agent demonstrating economically rational evidence purchasing, conditional x402 payments, and utility-based reputation feedback on Avalanche Fuji**

## Quick Links

- **[Setup Guide](SETUP.md)** — Installation and configuration
- **[Running the Demo](RUNNING_THE_DEMO.md)** — Complete demo walkthrough
- **[Limitations & Caveats](CAVEATS.md)** — Known issues and production considerations  
- **[Requirements Spec](.kiro/specs/project-completion-validation/requirements.md)** — 20 functional requirements
- **[Design Document](.kiro/specs/project-completion-validation/design.md)** — Architecture and design decisions

## Project Status

**This is a hackathon-sized proof-of-concept, not production-ready software.**

✅ **What's Implemented:**
- Full autonomous procurement loop (discovery → quote → payment → evidence → decision)
- Bayesian value-of-information calculations with stopping rules
- x402 conditional payments (demo and live modes on Avalanche Fuji)
- ERC-8004 reputation integration for provider filtering and feedback
- Deterministic budget enforcement (zero violations across all tests)
- Real-time dashboard with progressive event streaming

⚠️ **Limitations:**
- Minimal test coverage (35 tests across 5 files)
- Providers are hardcoded (no dynamic ERC-8004 registry queries)
- In-memory state only (no database persistence)
- No authentication, rate limiting, or multi-user support
- Single facilitator endpoint (no automatic failover)
- Many design requirements partially implemented

See [CAVEATS.md](CAVEATS.md) for complete details on limitations, missing features, and production deployment requirements.
```
