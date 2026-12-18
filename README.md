# Rewuu Feedback Forms — IFTTT Service

Rewuu Feedback Forms is **AI customer feedback software**. This repository is the free IFTTT service for Rewuu Feedback Forms: a zero-dependency Cloudflare Worker that implements the IFTTT Service Protocol (triggers, actions, OAuth2) so IFTTT Applets can share feedback form links and start automations when a new feedback response arrives.

- Service API base: `https://rewuu-ifttt-service.madashti23.workers.dev`
- Website: <https://rewuu.com>
- Privacy: <https://rewuu.com/privacy>
- Support: madashti23@gmail.com
- License: MIT
- Launch Applets: [APPLETS.md](APPLETS.md) — 12 Applet drafts for publication after service approval

## Triggers and actions

| Type | Name | Slug | Description |
| --- | --- | --- | --- |
| Trigger | New feedback response | `new_feedback_response` | Triggers when a customer shares new feedback through a Rewuu Feedback Forms form. |
| Action | Share feedback form link | `share_feedback_form_link` | Share a Rewuu Feedback Forms form link with a customer. |

### Ingredients

- Trigger `new_feedback_response`: `feedback_response`, `form_name`, `submitted_time`.
- Action `share_feedback_form_link` fields: `form_link`, `recipient_email`; ingredient: `shared_link`.

## IFTTT Service Protocol endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/ifttt/v1/status` | Service status (requires `IFTTT-Service-Key`). |
| GET | `/ifttt/v1/user/info` | User info (`data.id`, `data.name`, `data.url`). |
| POST | `/ifttt/v1/test/setup` | Test data and test access token for the IFTTT endpoint tests. |
| POST | `/ifttt/v1/triggers/new_feedback_response` | Timeline of feedback responses (at least 3 items for the endpoint test). |
| POST | `/ifttt/v1/actions/share_feedback_form_link` | Records the share request and returns the shared link. |
| POST | `/ifttt/v1/triggers/new_feedback_response/fields/:field/validate` | Field validation. |
| POST | `/ifttt/v1/actions/share_feedback_form_link/fields/:field/validate` | Field validation. |
| GET | `/oauth/authorize` | OAuth2 authorization endpoint with an IFTTT consent page. |
| POST | `/oauth/token` | OAuth2 token endpoint (`authorization_code` and `refresh_token` grants). |
| POST | `/api/feedback` | Internal helper: add a feedback response and notify the IFTTT Realtime API. Requires `X-Rewuu-Key`. |

The service uses OAuth2 (the only authentication mechanism IFTTT supports) with non-expiring refresh tokens. Access tokens are stored in Workers KV and are valid until removed; refresh tokens are not expired immediately when a new one is issued.

## Development

```bash
npm test              # node --test (unit tests)
npm run scan:wording  # public wording scan
npx wrangler dev      # local Worker
npx wrangler deploy   # deploy on the Cloudflare Workers Free plan
```

Configuration lives in `wrangler.toml`. Secrets are set with `npx wrangler secret put <NAME>` and are never committed:

- `IFTTT_SERVICE_KEY` — service key from the IFTTT Platform dashboard
- `IFTTT_CLIENT_SECRET` — OAuth2 client secret for the IFTTT service
- `REWUU_INGEST_KEY` — optional key for `POST /api/feedback`

## Setup

See [SETUP.md](SETUP.md) for the IFTTT Platform dashboard configuration (service details, authentication, trigger, action, endpoint tests, Applets and submission).

## License

MIT — see [LICENSE](LICENSE).
