# FocusTab 0.1.10 reviewer notes

FocusTab replaces the new-tab page with a Chinese search and research timer. It limits visits to listed entertainment and news sites and optionally classifies pages using a local or LAN Ollama service. It is free and requires no developer account or desktop tracker.

## Review with AI off

1. Install the store package and open a new tab. AI analysis is off on fresh installation. Existing users retain their saved choice.
2. Open a Google results page or the academic area of www.ablesci.com. Then open www.ablesci.com/tophot, tophub.today, a bilibili.com video or a zhihu.com answer. These protected destinations show the local blocking page, including when reached from search. The reading button opens WeRead.
3. Inspect the blocking settings. The daily shared cap is configurable from 1 to 60 minutes. The cooldown is at least five minutes. Disabling temporary passes removes their controls. Filtering custom sites, changing task, providing feedback or changing AI action cannot exempt a protected site.
4. Use the new-tab timer and search controls without a model. AI off leaves protected sites blocked.

## Review with a local model

1. Configure the base URL for a reviewer-controlled, running Ollama instance with qwen3:8b or qwen3:14b. Its origin settings must allow this store extension's exact origin. The extension does not change server settings or download models.
2. Review the disclosure, enable AI, and save. To exercise expiry quickly, set the pass duration to one minute. Open a listed site and request a pass. Periodic model checks and page classification share the same request budget.
3. The extension sends a constant short sample to verify model generation before granting access to a protected site. Failed verification does not consume a new allowance. Approved minutes are deducted at approval and expire at one deadline across tabs. Closing early does not refund minutes.
4. Open a second protected page, and a third-party article by clicking from a known news entry. At expiry they return to the blocking page. Reload the article with different tracking parameters. Verify that ordinary unrelated pages remain accessible. The local day change clears linked article paths except ones still open.
5. Available settings govern other selected sites. Page analysis uses a title, sanitized URL, optional task, and optional capped text excerpt. A user distraction label can reinforce blocking. Neither a model result nor a user label grants extra time on protected sites.

## Privacy and distribution

[Public privacy policy](https://github.com/poesein/FocusTab/blob/master/focus-tab/store/PRIVACY.md) and [permission justifications](PERMISSIONS.md) describe local and session data. Linked article records keep the origin and path. Query strings and fragments are discarded. The fixed verification sample contains no browsing data. Optional page analysis sends data only to the user's selected local or LAN service. Administrators of that service may keep logs. There are no developer analytics, ads, remote scripts or third-party AI vendors.

The Microsoft Edge Add-ons extension ID is adceokfkbijopejljphhldleopbpgcpd. Ordinary installations follow the browser's normal controls. Administrator-managed installations follow applicable Edge policies.
