# IFTTT Service Setup — Rewuu Feedback Forms

## 1. Account and service

1. Sign in or create a free IFTTT account at <https://ifttt.ai> with madashti23@gmail.com.
2. Open the IFTTT Platform developer dashboard: <https://ifttt.ai/mkt>.
3. Create a new service named **Rewuu Feedback Forms** (slug `rewuu`).

## 2. Service details

| Field | Value |
| --- | --- |
| Service name | Rewuu Feedback Forms |
| Category | AI customer feedback software |
| Description | See `LISTING.md` |
| Website URL | https://rewuu.com |
| Support email | madashti23@gmail.com |
| Applet logo | `assets/applet-logo-620.svg` (SVG, 620x620, transparent, white-only) |
| Brand color | `#4338CA` |
| Service icon | `assets/brand-icon-512.png` |

## 3. Service API

- **API URL prefix:** `https://rewuu-ifttt-service.madashti23.workers.dev`
- Protocol version: `/ifttt/v1`

Deploy the Worker and set the secrets:

```bash
cd rewuu-ifttt-service
npx wrangler deploy
npx wrangler secret put IFTTT_SERVICE_KEY
npx wrangler secret put IFTTT_CLIENT_SECRET
npx wrangler secret put REWUU_INGEST_KEY
```

## 4. Authentication

- **Authentication mechanism:** OAuth2
- **Client ID:** `rewuu-feedback-forms`
- **Client secret:** generated value entered in the dashboard, also stored as the Worker secret `IFTTT_CLIENT_SECRET`
- **OAuth2 Authorization URL:** `https://rewuu-ifttt-service.madashti23.workers.dev/oauth/authorize`
- **OAuth2 Token URL:** `https://rewuu-ifttt-service.madashti23.workers.dev/oauth/token`
- **User information endpoint:** `https://rewuu-ifttt-service.madashti23.workers.dev/ifttt/v1/user/info`
- **Redirect URI (IFTTT channel authorize URL):** `https://ifttt.com/channels/rewuu/authorize`
- **Refresh tokens:** enabled (non-expiring)

## 5. Trigger and action definitions

### Trigger — New feedback response (`new_feedback_response`)

- Description: Triggers when a customer shares new feedback through a Rewuu Feedback Forms form.
- Trigger field: Form name (`form_name`) — optional text; leave blank for all forms.
- Ingredients: Feedback response (`feedback_response`), Form name (`form_name`), Submitted time (`submitted_time`).

### Action — Share feedback form link (`share_feedback_form_link`)

- Description: Share a Rewuu Feedback Forms form link with a customer.
- Fields: Form link (`form_link`, required, text), Recipient email (`recipient_email`, required, text).
- Ingredient: Feedback form link shared (`shared_link`).

## 6. Endpoint tests

Run the platform endpoint and authentication tests from the service dashboard. The test setup endpoint returns:

- test access token
- trigger sample fields
- action sample fields
- action record skipping sample

The trigger endpoint returns at least three timeline items (a unique `meta.id` and Unix `meta.timestamp` for each item).

## 7. Applets and submission

1. Create and publish at least 12 Applets using the service (the 12 draft definitions are in `APPLETS.md`; ideas are in `LISTING.md`).
2. Open the service dashboard **Publish** tab and submit the service for review.
3. After approval, fill out the prelaunch marketing form IFTTT emails and choose the publication date.

Review time is documented by IFTTT as one to two weeks.
