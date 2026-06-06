# P-99 Practice Exam: AWS Hosting Handoff

## Executive Summary

This application is a fully static, client-side web application. It does not require an application server, database, container, Lambda function, Node.js runtime, or npm build step.

The complete deployable artifact is the contents of this directory:

`outputs/fire-practice-test-app/`

Recommended initial hosting architecture:

`Git repository or deployment package -> AWS Amplify Hosting -> CloudFront CDN -> HTTPS/custom domain`

An alternative architecture for teams that prefer infrastructure-level control:

`Private Amazon S3 bucket -> Amazon CloudFront with Origin Access Control -> ACM certificate -> Route 53`

## Application Architecture

The browser downloads the static files and runs all quiz behavior locally.

```text
index.html
  -> loads styles.css
  -> loads vendor/confetti.browser.min.js
  -> loads questions.js
  -> loads app.js
```

There are no network requests after the page assets load. Test selection, answer checking, scoring, missed-question review, and animations all run in the user's browser memory.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure, controls, quiz panels, and script loading order |
| `styles.css` | Responsive dark dashboard UI, hover effects, animations, and confetti fallback styles |
| `questions.js` | 100 P-99 questions, answer choices, correct-answer indexes, explanations, and categories |
| `app.js` | Quiz state, question/answer shuffling, rendering, scoring, navigation, review mode, and confetti triggering |
| `vendor/confetti.browser.min.js` | Locally hosted third-party `canvas-confetti` browser library |

Total application size is currently under 100 KB before compression.

## Runtime Behavior

- A test begins automatically when the page loads.
- Users can select a P-99 topic, exam/study mode, and question count.
- Questions and answer positions are shuffled for each test.
- State is stored only in JavaScript memory.
- Refreshing or closing the page resets the active test.
- Correct answers and explanations are contained in the downloaded `questions.js` file.
- No user information or test results are transmitted or stored.

## Build and Deployment Requirements

- Build command: none
- Package installation: none
- Runtime: static browser assets only
- Publish/root directory: directory containing `index.html`
- Default document: `index.html`
- SPA rewrite rule: not required because there is only one page and no client-side URL routing
- Server-side environment variables: none
- Secrets: none

Deployment must preserve the following relative paths:

```text
/
  index.html
  app.js
  questions.js
  styles.css
  vendor/
    confetti.browser.min.js
```

## Recommended AWS Plan: Amplify Hosting

Use AWS Amplify Hosting for the quickest managed deployment.

1. Store the application directory in a Git repository or upload it as a manual static deployment.
2. Configure Amplify Hosting to publish the directory containing `index.html`.
3. Connect the production custom domain.
4. Enable HTTPS.
5. Configure deployment access and branch protections according to organizational policy.
6. Enable access logs/CloudWatch monitoring if required.

Amplify Hosting provides managed CDN delivery, HTTPS, custom domains, and deployment workflows without requiring the team to manage CloudFront and S3 policies directly.

## Alternative AWS Plan: S3 and CloudFront

For a more infrastructure-managed deployment:

1. Create a private S3 bucket and keep S3 Block Public Access enabled.
2. Upload the five application assets while preserving paths.
3. Create a CloudFront distribution using the S3 bucket as its origin.
4. Configure CloudFront Origin Access Control so only CloudFront can read the bucket.
5. Set `index.html` as the default root object.
6. Use an ACM certificate and Route 53/custom DNS for HTTPS.
7. Invalidate CloudFront after deployments when cached files change.

## Suggested Cache Policy

- `index.html`: short cache duration or `Cache-Control: no-cache`
- `app.js`, `questions.js`, and `styles.css`: short cache duration until filenames are versioned
- `vendor/confetti.browser.min.js`: long cache duration because it is version-pinned

For stronger long-term caching, introduce content-hashed filenames during a future build-process upgrade.

## Security and Operational Notes

- The app contains no credentials, APIs, authentication, or personal data.
- Correct answers are visible to technically knowledgeable users because they are shipped to every browser in `questions.js`. This is acceptable for a practice app, but not for a secured or proctored examination.
- Progress is not persisted. Adding saved results, user accounts, or analytics would require a backend service and a privacy/security review.
- The UI creates some confetti particle styles dynamically. A strict Content Security Policy may require allowing inline styles or refactoring this animation.
- The locally stored third-party confetti file should be tracked and reviewed like any vendored dependency.
- The source PDF is not part of the hosted application.

## Future Backend Option

If the organization later needs accounts, progress history, question administration, or reporting, a possible AWS extension is:

```text
Amplify Hosting or CloudFront
  -> Amazon Cognito for authentication
  -> API Gateway and Lambda for application APIs
  -> DynamoDB for users, questions, attempts, and results
```

That backend is not needed for the current version.

## Acceptance Checks After Deployment

1. Open the HTTPS production URL.
2. Confirm the page loads without console errors or missing assets.
3. Start a 35-question test.
4. Confirm question and answer order changes after restarting.
5. Submit correct and incorrect answers and verify scoring.
6. Confirm correct answers trigger confetti.
7. Verify missed-question review.
8. Test desktop and mobile layouts.
