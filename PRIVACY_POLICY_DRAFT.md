# Privacy Policy for SF Record Copier

**Last Updated:** January 16, 2026

## Introduction

SF Record Copier ("we", "our", or "the extension") is a developer tool designed to assist Salesforce professionals in viewing and copying record data. We operate with a strict privacy-first philosophy: **your data belongs to you.**

## Data Collection

**We do not collect, store, share, or transmit any of your personal data, Salesforce data, or browsing activity.**

The extension operates entirely client-side within your browser. It performs the following actions _only_ when initiated by you:

1.  **Reads the current page URL** to identify the Salesforce Record ID.
2.  **Accesses your local Salesforce session cookies** solely to authenticate a direct call from your browser to the Salesforce API.
3.  **Fetches the record data** from Salesforce and copies it directly to your clipboard.

## Data Usage

- **No Remote Servers:** The extension does not communicate with any server other than the official Salesforce instance you are currently logged into.
- **No Analytics:** We do not track how you use the extension.
- **No Third Parties:** No data is shared with third parties, advertisers, or analytics providers.

## Permissions Usage

- **`activeTab`**: Used only to detect if you are currently on a legitimate Salesforce page.
- **`cookies`**: Used transiently to authorize the API request to Salesforce on your behalf. The session token is never stored or logged.
- **`clipboardWrite`**: Used exclusively to place the requested JSON data into your system clipboard.

## Contact

If you have questions about this policy, please contact us through the Chrome Web Store support tab.
