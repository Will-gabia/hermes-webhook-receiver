## 2026-04-14T01:32:27Z Task: initialization
- Hermes docs do not define a single authoritative webhook payload schema for this flow.
- Docker host access differs across macOS/Windows/Linux; docs must call out host.docker.internal vs host-gateway.
## 2026-04-14T10:58:00Z Task 6: Test Seam Gotcha
- A globally mocked `StdoutEventSink` caused every webhook-contract test to return `500`, including the happy path.
- Resolved by replacing the global module mock with an injected failing sink in only the sink-failure contract test.
## 2026-04-14T11:20:00Z Task 8: Hermes Plugin Compatibility Caveat
- Hermes plugin registration and metadata details remain ambiguous across versions, so the sample is explicitly documented as `plugin.yaml` + `register(ctx)` based and manual-registration only.
- Linux Docker setups may require `--add-host=host.docker.internal:host-gateway`; the plugin README now calls this out so users do not assume macOS/Windows host resolution behavior.
