# Launch Applets — Rewuu Feedback Forms (IFTTT)

Draft definitions for the 12 Applets required at launch. **Do not publish any Applet until the
Rewuu Feedback Forms service has been approved by IFTTT** (see `SETUP.md` §7).

- Company: **Rewuu**
- Product / service name: **Rewuu Feedback Forms**
- Category: **AI customer feedback software**
- Trigger used by Applets: `new_feedback_response` — fields: `form_name` (optional; leave blank
  to run on every form); ingredients: `feedback_response`, `form_name`, `submitted_time`.
- Action used by Applets: `share_feedback_form_link` — fields: `form_link` (required, full URL),
  `recipient_email` (required, valid email); ingredient: `shared_link`.

When building an Applet in the IFTTT dashboard, connect the Rewuu Feedback Forms service with the
hello@rewuu.com owner account, enter the field values below, and keep the title and description
exactly as written so the public copy matches the wording contract.

## Summary

| # | Applet title | Rewuu role | Other service |
| --- | --- | --- | --- |
| 1 | Share a feedback form link when a new row is added to Google Sheets | Action | Google Sheets |
| 2 | Share a feedback form link when a new email arrives in Gmail | Action | Gmail |
| 3 | Share a feedback form link on a daily schedule | Action | Schedule |
| 4 | Share a feedback form link when a new order is placed in Shopify | Action | Shopify |
| 5 | Share a feedback form link when a new subscriber joins Mailchimp | Action | Mailchimp |
| 6 | Share a feedback form link when a Google Calendar event starts | Action | Google Calendar |
| 7 | Get a notification when a new feedback response arrives | Trigger | Notifications |
| 8 | Add a new feedback response to a Google Sheets spreadsheet | Trigger | Google Sheets |
| 9 | Send an email for every new feedback response | Trigger | Email |
| 10 | Post a new feedback response to Slack | Trigger | Slack |
| 11 | Append a new feedback response to a Google Docs document | Trigger | Google Docs |
| 12 | Create a Todoist task from a new feedback response | Trigger | Todoist |

---

## 1. Share a feedback form link when a new row is added to Google Sheets

- **Rewuu role:** Action — `share_feedback_form_link`
- **Trigger (Google Sheets):** New row added to spreadsheet (spreadsheet / worksheet chosen by the user)
- **Action (Rewuu Feedback Forms):** Share feedback form link
  - `form_link`: the spreadsheet column holding the form link (ingredient from the new row)
  - `recipient_email`: the spreadsheet column holding the customer's email address
- **Description:** Keep a list of customers in Google Sheets and share a Rewuu Feedback Forms form link with each new customer.
- **Keywords:** customer feedback, feedback form, feedback form link, google sheets, spreadsheet, customer list

## 2. Share a feedback form link when a new email arrives in Gmail

- **Rewuu role:** Action — `share_feedback_form_link`
- **Trigger (Gmail):** New email received (label / search filters chosen by the user)
- **Action (Rewuu Feedback Forms):** Share feedback form link
  - `form_link`: the user's Rewuu Feedback Forms form link (same value for every run)
  - `recipient_email`: the sender's email address from the Gmail trigger
- **Description:** Reply to a new email by sharing a Rewuu Feedback Forms form link with the sender.
- **Keywords:** customer feedback, feedback form, gmail, email, reply with form, share link

## 3. Share a feedback form link on a daily schedule

- **Rewuu role:** Action — `share_feedback_form_link`
- **Trigger (Schedule):** Every day at a time chosen by the user
- **Action (Rewuu Feedback Forms):** Share feedback form link
  - `form_link`: the user's Rewuu Feedback Forms form link
  - `recipient_email`: the customer or team email address entered when the Applet is set up
- **Description:** Send a Rewuu Feedback Forms form link to a customer on a recurring daily schedule.
- **Keywords:** customer feedback, feedback form, schedule, daily reminder, follow up

## 4. Share a feedback form link when a new order is placed in Shopify

- **Rewuu role:** Action — `share_feedback_form_link`
- **Trigger (Shopify):** New order (store chosen by the user)
- **Action (Rewuu Feedback Forms):** Share feedback form link
  - `form_link`: the user's Rewuu Feedback Forms form link
  - `recipient_email`: the buyer's email address from the Shopify order
- **Description:** After a new Shopify order, share a Rewuu Feedback Forms form link with the buyer so they can share feedback in their own words.
- **Keywords:** customer feedback, feedback form, shopify, new order, ecommerce, buyer follow up

## 5. Share a feedback form link when a new subscriber joins Mailchimp

- **Rewuu role:** Action — `share_feedback_form_link`
- **Trigger (Mailchimp):** New subscriber added to an audience (audience chosen by the user)
- **Action (Rewuu Feedback Forms):** Share feedback form link
  - `form_link`: the user's Rewuu Feedback Forms form link
  - `recipient_email`: the subscriber's email address from the Mailchimp trigger
- **Description:** Welcome each new Mailchimp subscriber with a Rewuu Feedback Forms form link.
- **Keywords:** customer feedback, feedback form, mailchimp, new subscriber, email list, newsletter

## 6. Share a feedback form link when a Google Calendar event starts

- **Rewuu role:** Action — `share_feedback_form_link`
- **Trigger (Google Calendar):** Event starts (calendar chosen by the user; optional search terms)
- **Action (Rewuu Feedback Forms):** Share feedback form link
  - `form_link`: the user's Rewuu Feedback Forms form link
  - `recipient_email`: the attendee/organizer email address supplied by the calendar trigger
- **Description:** When a Google Calendar event starts, share a Rewuu Feedback Forms form link with the attendee.
- **Keywords:** customer feedback, feedback form, google calendar, event, meeting follow up

## 7. Get a notification when a new feedback response arrives

- **Rewuu role:** Trigger — `new_feedback_response`
  - `form_name`: leave blank to run for every form, or enter one form name
- **Trigger (Rewuu Feedback Forms):** New feedback response
- **Action (Notifications):** Send a notification
  - Title: `New feedback response`
  - Body: `{{FormName}} — {{FeedbackResponse}}` (built from the `form_name` and `feedback_response` ingredients)
- **Description:** Get a notification on your phone whenever a customer shares a new feedback response through Rewuu Feedback Forms.
- **Keywords:** customer feedback, feedback notification, feedback alert, push notification, new response

## 8. Add a new feedback response to a Google Sheets spreadsheet

- **Rewuu role:** Trigger — `new_feedback_response`
  - `form_name`: leave blank to run for every form, or enter one form name
- **Trigger (Rewuu Feedback Forms):** New feedback response
- **Action (Google Sheets):** Add row to spreadsheet (spreadsheet / worksheet chosen by the user)
  - Column 1: `Feedback response` → `{{FeedbackResponse}}`
  - Column 2: `Form name` → `{{FormName}}`
  - Column 3: `Submitted time` → `{{SubmittedTime}}`
- **Description:** Log every new feedback response from Rewuu Feedback Forms as a new row in a Google Sheets spreadsheet.
- **Keywords:** customer feedback, feedback form, google sheets, spreadsheet, log responses, export

## 9. Send an email for every new feedback response

- **Rewuu role:** Trigger — `new_feedback_response`
  - `form_name`: leave blank to run for every form, or enter one form name
- **Trigger (Rewuu Feedback Forms):** New feedback response
- **Action (Email):** Send me an email
  - Subject: `New feedback response from {{FormName}}`
  - Body: `{{FeedbackResponse}}` plus `Submitted: {{SubmittedTime}}`
- **Description:** Receive an email each time a customer shares a new feedback response through a Rewuu Feedback Forms form.
- **Keywords:** customer feedback, feedback form, email alert, new response, inbox

## 10. Post a new feedback response to Slack

- **Rewuu role:** Trigger — `new_feedback_response`
  - `form_name`: leave blank to run for every form, or enter one form name
- **Trigger (Rewuu Feedback Forms):** New feedback response
- **Action (Slack):** Post to channel (channel chosen by the user)
  - Message: `New feedback response in {{FormName}}: {{FeedbackResponse}}` (`Submitted: {{SubmittedTime}}`)
- **Description:** Share each new Rewuu Feedback Forms feedback response with your team in a Slack channel.
- **Keywords:** customer feedback, feedback form, slack, team chat, share response

## 11. Append a new feedback response to a Google Docs document

- **Rewuu role:** Trigger — `new_feedback_response`
  - `form_name`: leave blank to run for every form, or enter one form name
- **Trigger (Rewuu Feedback Forms):** New feedback response
- **Action (Google Docs):** Append to document (document chosen by the user)
  - Content: `{{FeedbackResponse}}` — `{{FormName}}` — `{{SubmittedTime}}`
- **Description:** Keep a running document of new feedback responses by appending each one to a Google Docs document.
- **Keywords:** customer feedback, feedback form, google docs, document, compile feedback, notes

## 12. Create a Todoist task from a new feedback response

- **Rewuu role:** Trigger — `new_feedback_response`
  - `form_name`: leave blank to run for every form, or enter one form name
- **Trigger (Rewuu Feedback Forms):** New feedback response
- **Action (Todoist):** Create task (project chosen by the user)
  - Content: `Follow up: {{FeedbackResponse}}` (`{{FormName}}`)
- **Description:** Turn each new feedback response into a Todoist task so your team can follow up on what matters.
- **Keywords:** customer feedback, feedback form, todoist, task, follow up, action item

---

## Publishing checklist (after IFTTT approves the service)

1. Confirm the service status is **Published / approved** in the IFTTT Platform dashboard.
2. Build each Applet above in the IFTTT web app or mobile app with the hello@rewuu.com account.
3. For every Applet, connect Rewuu Feedback Forms once (OAuth2 consent page) and keep the title,
   description and service name exactly as written.
4. Verify each Applet appears on the Rewuu Feedback Forms service page and count **12 published**.
5. Only then complete the IFTTT prelaunch marketing form and pick a publication date.

## Disclaimer

Rewuu Feedback Forms is not affiliated with or endorsed by IFTTT. Other service names are
trademarks of their respective owners.
