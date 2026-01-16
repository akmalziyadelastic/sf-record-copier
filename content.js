// SVG Icon for the pink arrow
const arrowIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="24px" height="24px"><path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>`;

// Style injection
const style = document.createElement('style');
style.textContent = `
  #sf-record-copier-btn {
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 999999;
    background-color: white;
    border: 2px solid #FF69B4; /* Pink border */
    border-radius: 50%;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0.5;
    transition: opacity 0.3s, transform 0.2s;
    box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    color: #FF69B4; /* Pink arrow */
    padding: 0;
  }
  #sf-record-copier-btn:hover {
    opacity: 1;
    transform: scale(1.1);
  }
  #sf-record-copier-btn svg {
    pointer-events: none;
  }
  .sf-copier-success {
    border-color: #4CAF50 !important;
    color: #4CAF50 !important;
  }
  .sf-copier-error {
    border-color: #F44336 !important;
    color: #F44336 !important;
  }
  .sf-copier-loading {
    animation: sf-spin 1s linear infinite;
    border-top-color: transparent !important;
  }
  @keyframes sf-spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(style);

const PREFIX_TO_OBJECT = {
  '005': 'User',
  '00e': 'Profile',
  '00D': 'Organization',
  '01p': 'ApexClass',
  '01q': 'ApexTrigger',
  '01r': 'WebLink', // Custom Button/Link
  '01I': 'CustomObject', // CustomEntityDefinition (Tooling) - tricky
  // Add more common standard objects just in case they appear in setup frame
  '001': 'Account',
  '003': 'Contact',
  '006': 'Opportunity',
  '500': 'Case',
  '00Q': 'Lead',
  '701': 'Campaign'
};

function getRecordDetails() {
  const path = window.location.pathname;
  const href = window.location.href;

  // 1. Standard Lightning Record Page
  // /lightning/r/Object/Id/view
  let match = path.match(/\/lightning\/r\/([a-zA-Z0-9_]+)\/([a-zA-Z0-9]+)\/view/);
  if (match) {
    return { object: match[1], id: match[2] };
  }

  // 2. Setup Page with 'address' parameter (Classic wrapper)
  // e.g. /lightning/setup/ManageUsers/page?address=%2F005...
  const url = new URL(href);
  const addressParams = url.searchParams.get('address');
  if (addressParams) {
    try {

      const decodedAddress = decodeURIComponent(addressParams);
      
      // Check for 'id=...' param inside the decoded address (Classic URL Common Pattern)
      // e.g. /p/own/Queue/d?id=00G...
      let idMatch = decodedAddress.match(/[?&]id=([a-zA-Z0-9]{15,18})(?:&|$)/);
      
      // If not found, look for path based ID /00G...
      if (!idMatch) {
         idMatch = decodedAddress.match(/\/([a-zA-Z0-9]{15,18})(?:[\?&]|$)/);
      }
      
      if (idMatch) {
         const id = idMatch[1];
         const prefix = id.substring(0, 3);
         const objectName = PREFIX_TO_OBJECT[prefix];
         
         // If we have a known prefix, return it.
         if (objectName) {
             return { object: objectName, id: id };
         } else {
             // If unknown object, return null object but valid ID.
             // Background script will resolve it using KeyPrefix provided by the ID.
             return { object: null, id: id };
         }
      } else {
        // Fallback: Check if the address parameter itself IS the ID (rare but possible in some redirects)
        const rawIdMatches = decodedAddress.match(/^([a-zA-Z0-9]{15,18})$/);
        if (rawIdMatches) {
            const id = rawIdMatches[1];
            const prefix = id.substring(0, 3);
            const objectName = PREFIX_TO_OBJECT[prefix];
             if (objectName) {
                 return { object: objectName, id: id };
             } else {
                 return { object: null, id: id };
             }
        }
      }
    } catch (e) {
      console.warn("SF Record Copier: Failed to parse address param", e);
    }
  }
  
  // 3. Setup User Page direct check (some weird setup URLs don't look like standard lightning/r)
  // e.g. /lightning/setup/ManageUsers/page?address=%2F005... matches above, but specialized pages might exist.
  // 4. Fallback: Generic ID search in standard URL query params?
  // e.g. some pages use ?id=xxx directly
  const idParam = url.searchParams.get('id') || url.searchParams.get('rowId');
  if (idParam && /^[a-zA-Z0-9]{15,18}$/.test(idParam)) {
       const prefix = idParam.substring(0, 3);
       const objectName = PREFIX_TO_OBJECT[prefix];
       return { object: objectName || null, id: idParam };
  }

  return null;
}

function createButton() {
  if (document.getElementById('sf-record-copier-btn')) return;

  const btn = document.createElement('button');
  btn.id = 'sf-record-copier-btn';
  btn.title = "Copy Record JSON";
  btn.innerHTML = arrowIcon;
  
  btn.addEventListener('click', handleCopy);
  document.body.appendChild(btn);
}

async function handleCopy() {
  const details = getRecordDetails();
  if (!details) return;

  const btn = document.getElementById('sf-record-copier-btn');
  // Set loading state
  btn.classList.add('sf-copier-loading');
  
  try {
    // Send message to background to fetch data
    const response = await sendMessage({ 
        action: "fetchRecord", 
        object: details.object, 
        id: details.id,
        url: window.location.href
    });
    
    if (!response.success) {
      throw new Error(response.error);
    }

    // Copy to Clipboard
    await navigator.clipboard.writeText(JSON.stringify(response.data, null, 2));
    
    // Success feedback
    btn.classList.remove('sf-copier-loading');
    btn.classList.add('sf-copier-success');
    
    setTimeout(() => {
       btn.classList.remove('sf-copier-success');
    }, 2000);

  } catch (err) {
    console.error("SF Record Copier Error:", err);
    // alert("Failed to copy record: " + err.message); // Removed alert
    btn.classList.remove('sf-copier-loading');
    btn.classList.add('sf-copier-error');
    
    // Show error in tooltip
    const originalTitle = btn.title;
    btn.title = "Error: " + err.message;

    setTimeout(() => {
       btn.classList.remove('sf-copier-error');
       btn.title = originalTitle;
    }, 3000);
  }
}

function sendMessage(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      // Handle the case where the background script might not respond or runtime is invalid (e.g. updated extension)
      if (chrome.runtime.lastError) {
          resolve({ success: false, error: chrome.runtime.lastError.message });
      } else {
          resolve(response);
      }
    });
  });
}

// Monitor URL changes
let lastUrl = location.href; 
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    checkAndInject();
  }
}).observe(document, {subtree: true, childList: true});

// Initial check
function checkAndInject() {
    if (getRecordDetails()) {
        createButton();
        const btn = document.getElementById('sf-record-copier-btn');
        if (btn) btn.style.display = 'flex';
    } else {
        const btn = document.getElementById('sf-record-copier-btn');
        if (btn) btn.style.display = 'none';
    }
}

// Also run generic interval to be safe
setInterval(checkAndInject, 1000);

checkAndInject();
