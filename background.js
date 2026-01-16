chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetchRecord") {
    handleFetch(request.object, request.id, request.url)
      .then(data => sendResponse({ success: true, data: data }))
      .catch(err => sendResponse({ success: false, error: err.toString() }));
    return true; // Keep channel open
  }
});

async function handleFetch(objectName, recordId, pageUrl) { 
  if (!pageUrl) {
      throw new Error("Content script did not provide current page URL.");
  }

  const pageOrigin = new URL(pageUrl).origin;
  const apiVersion = "v60.0";

  // Get all potential cookies
  const cookies = await getPotentialCookies(pageUrl);
  
  if (!cookies || cookies.length === 0) {
    throw new Error("Could not find any Salesforce session cookies. Please ensure you are logged in.");
  }

  let lastError = null;

  // Try each cookie
  for (const cookie of cookies) {
    // For each cookie, determine potential API endpoints (Instance URLs)
    // 1. The current page origin (e.g., lightning.force.com)
    // 2. The cookie's domain (e.g., my-domain.my.salesforce.com)
    const candidates = [pageOrigin];
    
    // Clean cookie domain to create a valid URL origin
    const cleanCookieDomain = cookie.domain.replace(/^\./, '');
    if (cleanCookieDomain && !pageOrigin.includes(cleanCookieDomain)) {
        // Only add if it looks like a full instance domain (has dots, not just 'salesforce.com')
        if (cleanCookieDomain.includes('.') && cleanCookieDomain !== 'salesforce.com' && cleanCookieDomain !== 'force.com') {
             candidates.push(`https://${cleanCookieDomain}`);
        }
    }

    for (const instanceUrl of candidates) {
        try {
            // 1. Resolve Object Name if missing
            let resolvedObjectName = objectName;
            if (!resolvedObjectName) {
                const prefix = recordId.substring(0, 3);
                try {
                    resolvedObjectName = await getObjectNameFromPrefix(prefix, instanceUrl, cookie.value, apiVersion);
                } catch (e) {
                     // If resolve fails (401), this specific combo (cookie + url) is bad
                     if (e.message.includes("401") || e.message.includes("Session expired")) {
                         continue; // Try next URL or Cookie
                     }
                     throw e; // Other error
                }
                
                if (!resolvedObjectName) continue; // Couldn't resolve, try next
            }
            
            // 2. Perform Data Fetch
            const url = `${instanceUrl}/services/data/${apiVersion}/sobjects/${resolvedObjectName}/${recordId}`;
            const data = await fetchValues(url, cookie.value);
            return data; // Success!

        } catch (err) {
            lastError = err;
            // If 401/403 (Auth) or 404 (Not Found - likely wrong org), we continue to next candidate/cookie.
            const isRetryable = err.message.includes("401") || 
                                err.message.includes("Session expired") || 
                                err.message.includes("403") || 
                                err.message.includes("404") || 
                                err.message.includes("NOT_FOUND");

            if (!isRetryable) {
                throw err; // Real error (e.g. 500), rethrow
            }
            // Logic continues to next candidate
        }
    }
  }

  throw lastError || new Error("Failed to fetch record. Session expired or incompatible domain.");
}

async function fetchValues(url, token) {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
      "Accept": "application/json"
    }
  });

  if (!response.ok) {
     const errorText = await response.text();
     // Simplify verification for 401s in content script
     if (response.status === 401) {
         throw new Error("401 Session expired");
     }
     throw new Error(`Salesforce API Error ${response.status}: ${errorText}`);
  }

  return response.json();
}

async function getObjectNameFromPrefix(prefix, instanceUrl, sessionId, apiVersion) {
    const q = `SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix = '${prefix}' LIMIT 1`;
    const url = `${instanceUrl}/services/data/${apiVersion}/query/?q=${encodeURIComponent(q)}`;
    
    const response = await fetch(url, {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${sessionId}`,
            "Content-Type": "application/json"
        }
    });
    
    if (response.ok) {
        const result = await response.json();
        if (result.records && result.records.length > 0) {
            return result.records[0].QualifiedApiName;
        }
    } else {
        if (response.status === 401) {
             throw new Error("401 Session expired");
        }
    }
    return null;
}

function getPotentialCookies(url) {
  return new Promise(resolve => {
    const currentUrlObj = new URL(url);
    const hostname = currentUrlObj.hostname;

    chrome.cookies.getAll({name: "sid"}, (cookies) => {
        if (!cookies || cookies.length === 0) {
            resolve([]);
            return;
        }
        
        // Return all non-empty cookies that match salesforce patterns
        // We prioritize those strictly matching the hostname, then others
        const sortedCookies = cookies.sort((a, b) => {
            const aScore = getCookieScore(a, hostname);
            const bScore = getCookieScore(b, hostname);
            return bScore - aScore;
        });

        resolve(sortedCookies);
    });
  });
}

function getCookieScore(cookie, hostname) {
    if (cookie.domain === hostname) return 100;
    if (hostname.endsWith(cookie.domain)) return 50; 
    if (cookie.domain.replace(/^\./, '') === hostname) return 50; 
    return 0;
}
