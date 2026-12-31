# Optional accounts and report history

The hosted preview uses the ShipReadyCloudV1 CloudFormation stack in us-east-2. Run `python cloud/stack.py` to render the template. The public app client ID, user pool login hostname and HTTP API endpoint in config.json come from stack outputs. These values are public. The browser has no AWS keys or app client secret. Only the packaged build includes sign-in. The callback and logout URL is the existing Amplify preview root.

## User flow

Choose Sign in before reviewing to avoid leaving the review page later. The hosted Cognito page supports email registration, verification, login and recovery. Save to my account is optional. If signed out, only the pending check results and OAuth flow parameters are kept in session storage while signing in. A redirect clears the current file review and unsaved AI plan. Download the plan first. Access tokens live only in memory and expire after one hour. Reloading the site requires signing in again. Use Sign out to end the hosted session.

My reports shows recent saved checks and deletion controls. The user pool separately stores account data such as email. Reports do not include source, repository names, paths, hashes, URLs, task descriptions, model inputs or AI messages. Reports carry the check results, type, generated ID, user ID, timestamps and processing state. The 30-day limit controls report visibility. DynamoDB TTL performs physical deletion asynchronously. Removing a saved report does not delete the account or refund usage.

## Boundaries

API Gateway validates Cognito access tokens and requires openid. The handler partitions by the verified subject and accepts only the 20 enumerated states and review type. Results come from the browser and are self-reported. The transaction writes a queued record and daily counter together. A keys-only DynamoDB stream runs the summary calculation asynchronously, including counting applied checks and choosing up to three review items in catalog order. The worker handles duplicate events and cannot recreate deleted reports. After five minutes unfinished jobs appear delayed. The worker retries up to five times. No offline source processing or hosted AI inference. Review and model execution still need the browser.

## Cost constraints

Keep the AWS Free Plan. No upgrade, paid subscription, SMS, NAT gateway, dedicated server, managed AI calls or paid support is needed. The API has a best-effort two requests per second and five burst throttle. There are ten saves per account per UTC day, five provisioned read and five write units for the table, 128 MB Lambda memory and seven days of log retention. These limits do not cap total AWS spend. Traffic, public sign-ups and Amplify downloads can consume credits. Check the AWS Free Tier dashboard before increasing limits or moving to production. If free credits or the free plan expire, availability may stop. Do not upgrade without explicit approval.

## Verification

Install moto[dynamodb]==5.1.16 in a test environment and run `python cloud/check.py`. This uses an offline database simulator. Serve dist locally and set SHIPREADY_TEST_URL to its root URL including trailing slash for `python cloud/browser_check.py`. OAuth and API responses are simulated. Separately verify the live authorization page, unauthenticated API rejection, background processing and deployed assets. Real email delivery and the signed-in round trip require a test account.
