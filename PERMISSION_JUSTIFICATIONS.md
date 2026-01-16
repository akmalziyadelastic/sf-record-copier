### Permission Justifications (for Privacy Practices Tab)

**activeTab**
"This permission is required to identify the Salesforce record ID and Object Name from the URL of the currently active tab when the user initiates the action. This ensures the extension only acts on the specific page the user is viewing."

**clipboardWrite**
"This permission is strictly used to copy the JSON data response from the Salesforce API directly to the user's clipboard, which is the core functionality of the extension."

**cookies**
"This permission is essential to securely read the existing 'sid' (Session ID) cookie from the user's active Salesforce session. This authorized session token is solely used to make a direct client-side API call to fetch record data, eliminating the need for the user to log in again. No cookies are stored or transmitted elsewhere."

**Host Permissions (_://_.salesforce.com/_, _://_.force.com/_, etc.)**
"This extension is a developer tool designed specifically for Salesforce. These host permissions are required to inject the 'Copy' button into Salesforce pages (content script) and to enable the background script to make API calls to the Salesforce REST API (which resides on these domains) to retrieve record data."
