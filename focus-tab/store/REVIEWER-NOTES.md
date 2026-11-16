# Reviewer Notes — FocusTab 0.1.9

## Purpose and installation behavior

FocusTab is a focus-oriented new-tab extension with URL-rule blocking, task reminders, and optional local AI page classification. Installing it replaces the browser new-tab page. This replacement is an intentional, disclosed core feature. No separate desktop tracker is required. There is no payment, extension account, advertising, or developer analytics.

Version 0.1.9 limits the shared daily temporary-pass budget to 60 minutes and requires at least 5 minutes of cooldown after a pass ends. The update adjusts legacy values outside these limits and retains the recorded usage. Website blocking and reminders work without an AI server.

## Basic review without an AI service

1. Install the uploaded package and open a new tab. Confirm the Chinese search-first page and settings entry.
2. Open Settings → 内容判断 (Content analysis). On a fresh installation, AI is off. The nearby explanation states what data will be sent and that the destination is the configured local/LAN service. Do not enable it if no test service is available.
3. Open https://www.ablesci.com/ to confirm the academic home is retained. Navigate directly to https://www.ablesci.com/tophot or https://tophub.today/ to exercise the default URL rules. The local explanation page offers return-to-search and WeRead navigation.
4. Google and supported search-results routes are excluded from AI classification. Specific opened content pages may be eligible when AI is enabled.
5. In blocking settings, review temporary-pass duration, shared daily quota, and cooldown. An approved pass applies globally to ordinary HTTP/HTTPS pages and new tabs until one shared expiry. Reopening the pass does not extend its expiry or deduct the quota twice. All approved minutes are charged even if browsing stops early. Disabling temporary passes removes their UI and revokes existing exceptions.
6. Create a harmless task through the new-tab search or task controls. Timers issue reminders; task expiry does not by itself forcibly close working material.

These are review instructions, not a claim that every item has already passed live Edge acceptance. Test records and their limitations are listed separately in the release evidence.

## Optional AI review

AI is off by default, and no server credentials or private endpoint are bundled. To review this feature, run or use your own trusted Ollama service on localhost or a private IPv4 LAN address with an existing qwen3:8b or qwen3:14b model. Configure its base URL in settings, choose an available model, and test the connection. The extension does not download models or accept ordinary public-internet AI endpoints.

If your server enforces browser origins, allow only the exact chrome-extension:// origin shown by this installed build. The store-assigned extension ID may differ from the development build; do not use an unconfirmed development ID or a wildcard origin. The extension does not modify server settings or restart services.

After reading the transfer disclosure, explicitly enable and save AI analysis. On an eligible selected-site page in the foreground, default limits are a 20-second stable dwell, at least 90 seconds between requests, and at most 12 requests/hour. The default model is qwen3:14b; defaults can be changed in settings. A response may additionally take model loading and inference time. Manual checks obey the same request budget. Optional task text, title, sanitized URL, and a length-limited excerpt in excerpt mode are sent to the configured service. Metadata-only mode omits the excerpt.

Use harmless public working/tutorial and entertainment examples. Classifier output is probabilistic; unsure results, unavailable models, errors, and timeouts retain the content page, while URL rules remain independent. Video input is textual metadata, not video or audio analysis.

The model returns a bounded JSON label, confidence, and reason. This is data, never remote executable code. No remotely hosted extension code is loaded.

## Privacy and permissions

Full details: https://github.com/poesein/FocusTab/blob/master/focus-tab/store/PRIVACY.md

Permission justifications are in PERMISSIONS.md. The extension has no history, cookies, desktopCapture, debugger, or externally_connectable permission. Broad HTTP/HTTPS access supports user-defined sites and user-configured LAN endpoints; content analysis is restricted by selected sites, foreground/activity state, and known private/search-path exclusions.

Preferences, tasks, explicit feedback, and aggregate quotas are stored locally. Feedback matching includes task text and page identifiers, capped at 200 records. Its validity defaults to 90 days; expired feedback is excluded before its later persistent cleanup on a feedback save or manual clear. Session state may include current URLs/titles, cached judgment metadata, and request timestamps. Full page excerpts are not persisted. The configured AI service may independently retain request logs; HTTP LAN requests are not encrypted.

Normal searches navigate to Google or the chosen provider and send the query to that provider. The developer does not receive AI data, search requests, or feedback.

## Distribution and administrator deployment

Initial intended visibility is Hidden, to support the owner's staged deployment. Hidden removes discovery through store search/browsing; anyone with the listing URL can still access it. It is not private access control.

An ordinary installation can be disabled or uninstalled. The extension does not claim otherwise. If an administrator later configures Microsoft Edge force-installation policy, it must use the actual ID assigned by the store. This submission does not promise preservation of the unpacked build ID or browser storage across a different-ID migration.

## Remaining submission-dependent information

- Actual store-assigned extension ID and listing URL: fill from Partner Center after package registration.
- Publisher identity and any required account/contact verification: use the account holder's true information.
- Privacy URL availability and store media: confirm against published files and actual submitted-version screenshots.
- Certification status: report the actual Partner Center status; submission is not approval or store availability.
