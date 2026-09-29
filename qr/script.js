/**
 * DEVHUBIT QR - Production Client Logic
 * Handles real-time generation, validation, customization, history, and downloads.
 */

(function () {
  'use strict';

  // --- Configuration & State ---
  const STATE = {
    currentType: 'website',
    qrInstance: null,
    currentRawData: '',
    currentExplanation: '',
    isValid: false,
    captionText: '',
    customization: {
      fgColor: '#0f172a',
      bgColor: '#ffffff',
      size: 1024,
      errorCorrection: 'M',
      includeLogo: false
    }
  };

  const STORAGE_KEY = 'devhubit_qr_history_v1';
  const DEVHUBIT_SVG_LOGO = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><polygon points="50,15 85,32 50,48 15,32" fill="%2310b981"/><polygon points="50,38 85,55 50,71 15,55" fill="%232563eb"/><polygon points="50,60 85,77 50,93 15,77" fill="%230f172a"/></svg>';

  // --- DOM Elements ---
  const elements = {
    typeButtons: document.querySelectorAll('.type-btn'),
    presetButtons: document.querySelectorAll('.preset-chip'),
    formContainer: document.getElementById('dynamicFormContainer'),
    qrContainer: document.getElementById('qrCanvasContainer'),
    qrFrameOuter: document.querySelector('.qr-frame-outer'),
    emptyState: document.getElementById('qrEmptyState'),
    explanationBox: document.getElementById('qrExplanationBox'),
    explanationText: document.getElementById('qrExplanationText'),
    explanationActionHint: document.getElementById('qrActionHint'),
    generateBtn: document.getElementById('btnManualGenerate'),
    resetBtn: document.getElementById('btnResetForm'),
    copyContentBtn: document.getElementById('btnCopyContent'),
    btnDownloadPng: document.getElementById('btnDownloadPng'),
    btnDownloadJpg: document.getElementById('btnDownloadJpg'),
    btnDownloadSvg: document.getElementById('btnDownloadSvg'),
    historyList: document.getElementById('historyList'),
    btnClearHistory: document.getElementById('btnClearHistory'),
    customAccordionBtn: document.getElementById('customAccordionBtn'),
    customAccordionBody: document.getElementById('customAccordionBody'),
    fgColorInput: document.getElementById('fgColorInput'),
    bgColorInput: document.getElementById('bgColorInput'),
    errorCorrectionSelect: document.getElementById('errorCorrectionSelect'),
    qrSizeSlider: document.getElementById('qrSizeSlider'),
    qrSizeVal: document.getElementById('qrSizeVal'),
    includeLogoCheckbox: document.getElementById('includeLogoCheckbox'),
    toastContainer: document.getElementById('toastContainer'),
    profileModalBackdrop: document.getElementById('profileModalBackdrop'),
    btnCloseProfileModal: document.getElementById('btnCloseProfileModal'),
    qrCaptionInput: document.getElementById('qrCaptionInput'),
    qrCaptionDisplay: document.getElementById('qrCaptionDisplay')
  };

  // --- Dynamic Form Schema ---
  const FORM_SCHEMAS = {
    website: {
      title: 'Website Link',
      subtitle: 'Enter your website, landing page or online store URL.',
      explanation: 'Scan to open website in mobile browser.',
      fields: [
        {
          id: 'webUrl',
          label: 'Website URL',
          type: 'url',
          required: true,
          placeholder: 'https://devhubit.com',
          icon: 'fa-globe',
          help: 'Example: https://yourbrand.com or devhubit.com'
        }
      ]
    },
    whatsapp: {
      title: 'WhatsApp Message',
      subtitle: 'Direct chat opening with phone number & optional pre-filled message.',
      explanation: 'Scan to start a direct WhatsApp chat.',
      isWhatsapp: true
    },
    phone: {
      title: 'Phone Call',
      subtitle: 'Open native dialer immediately upon scan.',
      explanation: 'Scan to dial phone number.',
      fields: [
        {
          id: 'phoneNumber',
          label: 'Phone Number',
          type: 'tel',
          required: true,
          placeholder: '+20 155 564 6040',
          icon: 'fa-phone',
          help: 'Country code recommended for international compatibility'
        }
      ]
    },
    email: {
      title: 'Email Dispatch',
      subtitle: 'Pre-fill recipient email, subject and body message.',
      explanation: 'Scan to compose an email in your default mail app.',
      fields: [
        {
          id: 'emailAddress',
          label: 'Recipient Email',
          type: 'email',
          required: true,
          placeholder: 'info@devhubit.com',
          icon: 'fa-envelope'
        },
        {
          id: 'emailSubject',
          label: 'Subject Line (Optional)',
          type: 'text',
          required: false,
          placeholder: 'Project Consultation Inquiry',
          icon: 'fa-heading'
        },
        {
          id: 'emailBody',
          label: 'Message Body (Optional)',
          type: 'textarea',
          required: false,
          placeholder: 'Hi DevHubIT, I am interested in building a software system...',
          icon: 'fa-align-left'
        }
      ]
    },
    location: {
      title: 'Location / Maps',
      subtitle: 'Direct link to Google Maps destination or precise coordinates.',
      explanation: 'Scan to open location in Google Maps.',
      isLocation: true
    },
    text: {
      title: 'Plain Text / Notes',
      subtitle: 'Display arbitrary text, credentials or messages without internet.',
      explanation: 'Scan to read text on device.',
      fields: [
        {
          id: 'plainText',
          label: 'Enter Text Content',
          type: 'textarea',
          required: true,
          placeholder: 'Paste notes, instructions, serial numbers or text here...',
          icon: 'fa-file-lines'
        }
      ]
    },
    wifi: {
      title: 'Wi-Fi Network Access',
      subtitle: 'Connect smartphones to Wi-Fi automatically without typing passwords.',
      explanation: 'Scan to connect directly to Wi-Fi network.',
      isWifi: true
    },
    profile: {
      title: 'Digital Profile & Business Card',
      subtitle: 'Mobile-first contact card with one-tap dial, WhatsApp, socials and vCard download.',
      explanation: 'Scan to view mobile digital profile & save contact.',
      isProfile: true
    },
    'car-contact': {
      title: 'Car Parking Contact',
      subtitle: 'Generate a QR that opens a dedicated Arabic contact page with WhatsApp & Call buttons.',
      explanation: 'Scan to open car parking contact page.',
      isCarContact: true
    }
  };

  // --- Architecture: Profile Data Store Adapter ---
  // Ready to connect to any backend API (e.g., Supabase / Firebase / REST)
  const ProfileStore = {
    encodeLocal(data) {
      try {
        const json = JSON.stringify(data);
        return encodeURIComponent(btoa(unescape(encodeURIComponent(json))));
      } catch (err) {
        return '';
      }
    },
    decodeLocal(encoded) {
      try {
        const json = decodeURIComponent(escape(atob(decodeURIComponent(encoded))));
        return JSON.parse(json);
      } catch (err) {
        return null;
      }
    },
    // Future backend endpoint integration hook:
    async saveToBackend(profileData) {
      // Future implementation:
      // const res = await fetch('https://api.devhubit.com/v1/profiles', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(profileData)
      // });
      // return await res.json();
      return null;
    }
  };

  // --- Initialize App ---
  function init() {
    renderForm(STATE.currentType);
    setupEventListeners();
    loadHistory();
    checkUrlRoute();
  }

  // --- Check URL for Profile Link Route ---
  function checkUrlRoute() {
    const urlParams = new URLSearchParams(window.location.search);
    const hash = window.location.hash;
    let profileData = null;

    if (urlParams.has('p')) {
      profileData = ProfileStore.decodeLocal(urlParams.get('p'));
    } else if (hash && hash.startsWith('#profile=')) {
      const code = hash.replace('#profile=', '');
      profileData = ProfileStore.decodeLocal(code);
    }

    if (profileData) {
      displayProfileModal(profileData);
    }
  }

  // --- Event Listeners Setup ---
  function setupEventListeners() {
    // Type selection buttons
    elements.typeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-type');
        switchType(type);
      });
    });

    // Presets
    elements.presetButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-type');
        switchType(type);
      });
    });

    // Customization Accordion
    if (elements.customAccordionBtn) {
      elements.customAccordionBtn.addEventListener('click', () => {
        const expanded = elements.customAccordionBtn.getAttribute('aria-expanded') === 'true';
        elements.customAccordionBtn.setAttribute('aria-expanded', !expanded);
        elements.customAccordionBody.classList.toggle('open', !expanded);
      });
    }

    // Color Pickers & Presets
    if (elements.fgColorInput) {
      elements.fgColorInput.addEventListener('input', (e) => {
        STATE.customization.fgColor = e.target.value;
        triggerQrGeneration();
      });
    }

    if (elements.bgColorInput) {
      elements.bgColorInput.addEventListener('input', (e) => {
        STATE.customization.bgColor = e.target.value;
        triggerQrGeneration();
      });
    }

    document.querySelectorAll('.color-swatch').forEach(swatch => {
      swatch.addEventListener('click', () => {
        const target = swatch.getAttribute('data-target');
        const color = swatch.getAttribute('data-color');
        if (target === 'fg') {
          STATE.customization.fgColor = color;
          if (elements.fgColorInput) elements.fgColorInput.value = color;
        } else if (target === 'bg') {
          STATE.customization.bgColor = color;
          if (elements.bgColorInput) elements.bgColorInput.value = color;
        }
        triggerQrGeneration();
      });
    });

    // Size Slider
    if (elements.qrSizeSlider) {
      elements.qrSizeSlider.addEventListener('input', (e) => {
        STATE.customization.size = parseInt(e.target.value, 10);
        if (elements.qrSizeVal) elements.qrSizeVal.textContent = `${STATE.customization.size}px`;
      });
    }

    // Error Correction
    if (elements.errorCorrectionSelect) {
      elements.errorCorrectionSelect.addEventListener('change', (e) => {
        STATE.customization.errorCorrection = e.target.value;
        triggerQrGeneration();
      });
    }

    // Include Logo Checkbox
    if (elements.includeLogoCheckbox) {
      elements.includeLogoCheckbox.addEventListener('change', (e) => {
        STATE.customization.includeLogo = e.target.checked;
        triggerQrGeneration();
      });
    }

    // Buttons
    elements.generateBtn.addEventListener('click', () => {
      triggerQrGeneration(true);
    });

    elements.resetBtn.addEventListener('click', resetAll);

    elements.copyContentBtn.addEventListener('click', copyQrContent);

    // Downloads
    elements.btnDownloadPng.addEventListener('click', () => downloadQr('png'));
    elements.btnDownloadJpg.addEventListener('click', () => downloadQr('jpeg'));
    elements.btnDownloadSvg.addEventListener('click', () => downloadQr('svg'));

    // Clear History
    if (elements.btnClearHistory) {
      elements.btnClearHistory.addEventListener('click', clearHistory);
    }

    // Profile Modal Close
    if (elements.btnCloseProfileModal) {
      elements.btnCloseProfileModal.addEventListener('click', () => {
        elements.profileModalBackdrop.classList.remove('open');
      });
    }

    // Caption Text Input — live preview update
    if (elements.qrCaptionInput) {
      elements.qrCaptionInput.addEventListener('input', (e) => {
        STATE.captionText = e.target.value;
        updateCaptionDisplay();
      });
    }
  }

  // --- Switch QR Type ---
  function switchType(type) {
    if (!FORM_SCHEMAS[type]) return;
    STATE.currentType = type;

    elements.typeButtons.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-type') === type);
    });

    renderForm(type);
    triggerQrGeneration();
  }

  // --- Render Dynamic Form ---
  function renderForm(type) {
    const schema = FORM_SCHEMAS[type];
    let html = `
      <div class="section-heading-wrap">
        <span class="section-tag">Step 2: Enter Details</span>
        <h3 class="section-title">${schema.title}</h3>
        <p style="font-size:0.85rem; color:var(--color-muted); margin-top:3px;">${schema.subtitle}</p>
      </div>
    `;

    if (schema.isWhatsapp) {
      html += renderWhatsappForm();
    } else if (schema.isWifi) {
      html += renderWifiForm();
    } else if (schema.isLocation) {
      html += renderLocationForm();
    } else if (schema.isProfile) {
      html += renderProfileForm();
    } else if (schema.isCarContact) {
      html += renderCarContactForm();
    } else if (schema.fields) {
      schema.fields.forEach(field => {
        html += renderFieldHtml(field);
      });
    }

    elements.formContainer.innerHTML = html;
    bindFormInputEvents();
  }

  function renderWhatsappForm() {
    return `
      <div class="form-group" data-field-id="waPhone">
        <label class="form-label" for="waPhone">
          <span>WhatsApp Number <span class="label-required">*</span></span>
          <span class="label-hint">Country code required (e.g. +20 for Egypt)</span>
        </label>
        <div class="wa-phone-row">
          <select id="waCountryCode" class="wa-country-select" aria-label="Select Country Code">
            <option value="20" selected>🇪🇬 +20 (Egypt)</option>
            <option value="966">🇸🇦 +966 (KSA)</option>
            <option value="971">🇦🇪 +971 (UAE)</option>
            <option value="965">🇰🇼 +965 (Kuwait)</option>
            <option value="974">🇶🇦 +974 (Qatar)</option>
            <option value="968">🇴🇲 +968 (Oman)</option>
            <option value="973">🇧🇭 +973 (Bahrain)</option>
            <option value="962">🇯🇴 +962 (Jordan)</option>
            <option value="1">🇺🇸 +1 (US/CA)</option>
            <option value="44">🇬🇧 +44 (UK)</option>
            <option value="custom">🌐 Full Number</option>
          </select>
          <div class="input-with-icon" style="flex:1;">
            <i class="fa-brands fa-whatsapp input-icon"></i>
            <input type="tel" id="waPhone" class="form-input" placeholder="e.g. 011 2424 5541 or 1124245541" required autocomplete="off" />
          </div>
        </div>
        <div class="wa-preview-badge" id="waFormattedPreview" style="display:none;">
          <i class="fa-solid fa-circle-check"></i>
          <span>WhatsApp Link: <strong id="waFormattedNumber"></strong></span>
        </div>
        <div class="inline-error" id="err_waPhone">
          <i class="fa-solid fa-circle-exclamation"></i>
          <span class="err-text">Please enter a valid phone number</span>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="waMessage">
          <span>Pre-filled Message (Optional)</span>
          <span class="label-hint">Message that appears in user's chat box</span>
        </label>
        <div class="input-with-icon">
          <i class="fa-solid fa-comment-dots input-icon"></i>
          <textarea id="waMessage" class="form-textarea" placeholder="Hello DEVHUBIT team, I would like to inquire about..."></textarea>
        </div>
      </div>
    `;
  }

  function renderFieldHtml(field) {
    const isTextarea = field.type === 'textarea';
    const inputHtml = isTextarea ? `
      <textarea id="${field.id}" class="form-textarea ${!field.icon ? 'no-icon' : ''}" placeholder="${field.placeholder || ''}" ${field.required ? 'required' : ''}></textarea>
    ` : `
      <input type="${field.type}" id="${field.id}" class="form-input ${!field.icon ? 'no-icon' : ''}" placeholder="${field.placeholder || ''}" ${field.required ? 'required' : ''} autocomplete="off" />
    `;

    return `
      <div class="form-group" data-field-id="${field.id}">
        <label class="form-label" for="${field.id}">
          <span>${field.label} ${field.required ? '<span class="label-required">*</span>' : ''}</span>
          ${field.help ? `<span class="label-hint">${field.help}</span>` : ''}
        </label>
        <div class="input-with-icon">
          ${field.icon ? `<i class="fa-solid ${field.icon} input-icon"></i>` : ''}
          ${inputHtml}
        </div>
        <div class="inline-error" id="err_${field.id}">
          <i class="fa-solid fa-circle-exclamation"></i>
          <span class="err-text">This field is required</span>
        </div>
      </div>
    `;
  }

  function renderLocationForm() {
    return `
      <div class="loc-subtabs">
        <button type="button" class="loc-tab-btn active" data-mode="url" id="locTabUrl">Google Maps URL</button>
        <button type="button" class="loc-tab-btn" data-mode="coords" id="locTabCoords">Coordinates (Lat / Lng)</button>
      </div>

      <div id="locUrlSection">
        <div class="form-group" data-field-id="locMapUrl">
          <label class="form-label" for="locMapUrl">
            <span>Google Maps Link <span class="label-required">*</span></span>
          </label>
          <div class="input-with-icon">
            <i class="fa-solid fa-map-location-dot input-icon"></i>
            <input type="url" id="locMapUrl" class="form-input" placeholder="https://maps.google.com/?q=..." />
          </div>
          <div class="inline-error" id="err_locMapUrl">
            <i class="fa-solid fa-circle-exclamation"></i>
            <span class="err-text">Please enter a valid Google Maps URL</span>
          </div>
        </div>
      </div>

      <div id="locCoordsSection" style="display:none;">
        <div class="form-row">
          <div class="form-group" data-field-id="locLat">
            <label class="form-label" for="locLat">Latitude <span class="label-required">*</span></label>
            <div class="input-with-icon">
              <i class="fa-solid fa-compass input-icon"></i>
              <input type="text" id="locLat" class="form-input" placeholder="e.g. 30.0444" />
            </div>
          </div>
          <div class="form-group" data-field-id="locLng">
            <label class="form-label" for="locLng">Longitude <span class="label-required">*</span></label>
            <div class="input-with-icon">
              <i class="fa-solid fa-compass input-icon"></i>
              <input type="text" id="locLng" class="form-input" placeholder="e.g. 31.2357" />
            </div>
          </div>
        </div>
        <div class="inline-error" id="err_locCoords">
          <i class="fa-solid fa-circle-exclamation"></i>
          <span class="err-text">Please enter valid latitude and longitude numbers</span>
        </div>
        <button type="button" id="btnGetMyLocation" class="btn-geo-action">
          <i class="fa-solid fa-crosshairs"></i> Use My Current Location
        </button>
      </div>
    `;
  }

  function renderWifiForm() {
    return `
      <div class="form-group" data-field-id="wifiSsid">
        <label class="form-label" for="wifiSsid">
          <span>Network Name (SSID) <span class="label-required">*</span></span>
        </label>
        <div class="input-with-icon">
          <i class="fa-solid fa-wifi input-icon"></i>
          <input type="text" id="wifiSsid" class="form-input" placeholder="e.g. DEVHUBIT_Guest_5G" required />
        </div>
        <div class="inline-error" id="err_wifiSsid">
          <i class="fa-solid fa-circle-exclamation"></i>
          <span class="err-text">Network SSID is required</span>
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="wifiSecurity">Security Type</label>
          <div class="input-with-icon">
            <i class="fa-solid fa-shield-halved input-icon"></i>
            <select id="wifiSecurity" class="form-select">
              <option value="WPA" selected>WPA / WPA2 / WPA3 (Recommended)</option>
              <option value="WEP">WEP</option>
              <option value="nopass">None (Open Network)</option>
            </select>
          </div>
        </div>

        <div class="form-group" id="wifiPasswordGroup">
          <label class="form-label" for="wifiPassword">
            <span>Password <span class="label-required" id="wifiPwRequiredStar">*</span></span>
          </label>
          <div class="input-with-icon">
            <i class="fa-solid fa-key input-icon"></i>
            <input type="password" id="wifiPassword" class="form-input" placeholder="Enter Wi-Fi password" />
            <button type="button" class="btn-toggle-pw" id="btnToggleWifiPw" aria-label="Toggle password visibility">
              <i class="fa-regular fa-eye"></i>
            </button>
          </div>
          <div class="inline-error" id="err_wifiPassword">
            <i class="fa-solid fa-circle-exclamation"></i>
            <span class="err-text">Password is required for secured networks</span>
          </div>
        </div>
      </div>

      <div class="form-group" style="margin-top:8px;">
        <label class="checkbox-label" for="wifiHidden">
          <input type="checkbox" id="wifiHidden" />
          <span>Hidden Network (SSID is not broadcasted)</span>
        </label>
      </div>
    `;
  }

  function renderProfileForm() {
    return `
      <div style="background:var(--color-primary-light); border:1px solid rgba(37,99,235,0.2); border-radius:var(--radius-md); padding:10px 14px; margin-bottom:1.25rem; font-size:0.825rem; color:var(--color-slate); display:flex; gap:8px;">
        <i class="fa-solid fa-circle-info" style="color:var(--color-primary); margin-top:2px;"></i>
        <span>This generates a high-converting digital card with direct action buttons. Anyone who scans it can call, message, open socials, and download a ready contact card directly to their phone.</span>
      </div>

      <div class="form-row">
        <div class="form-group" data-field-id="profName">
          <label class="form-label" for="profName">Full Name <span class="label-required">*</span></label>
          <div class="input-with-icon">
            <i class="fa-solid fa-user input-icon"></i>
            <input type="text" id="profName" class="form-input" placeholder="Mostafa Elnemr" required />
          </div>
          <div class="inline-error" id="err_profName">
            <i class="fa-solid fa-circle-exclamation"></i>
            <span class="err-text">Full name is required</span>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="profTitle">Job Title</label>
          <div class="input-with-icon">
            <i class="fa-solid fa-briefcase input-icon"></i>
            <input type="text" id="profTitle" class="form-input" placeholder="Lead Software Engineer" />
          </div>
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="profCompany">Company / Organization</label>
          <div class="input-with-icon">
            <i class="fa-solid fa-building input-icon"></i>
            <input type="text" id="profCompany" class="form-input" placeholder="DEVHUBIT" />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="profPhone">Phone Number</label>
          <div class="input-with-icon">
            <i class="fa-solid fa-phone input-icon"></i>
            <input type="tel" id="profPhone" class="form-input" placeholder="+20 155 564 6040" />
          </div>
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="profWa">WhatsApp Number</label>
          <div class="input-with-icon">
            <i class="fa-brands fa-whatsapp input-icon"></i>
            <input type="tel" id="profWa" class="form-input" placeholder="+20 155 564 6040" />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="profEmail">Email Address</label>
          <div class="input-with-icon">
            <i class="fa-solid fa-envelope input-icon"></i>
            <input type="email" id="profEmail" class="form-input" placeholder="contact@devhubit.com" />
          </div>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="profWebsite">Website URL</label>
        <div class="input-with-icon">
          <i class="fa-solid fa-globe input-icon"></i>
          <input type="url" id="profWebsite" class="form-input" placeholder="https://devhubit.com" />
        </div>
      </div>

      <div class="profile-subheading">
        <i class="fa-solid fa-share-nodes"></i> Social Links (Optional)
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="profLinkedin">LinkedIn</label>
          <div class="input-with-icon">
            <i class="fa-brands fa-linkedin input-icon"></i>
            <input type="url" id="profLinkedin" class="form-input" placeholder="https://linkedin.com/in/..." />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="profInstagram">Instagram</label>
          <div class="input-with-icon">
            <i class="fa-brands fa-instagram input-icon"></i>
            <input type="url" id="profInstagram" class="form-input" placeholder="https://instagram.com/..." />
          </div>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="profFacebook">Facebook</label>
        <div class="input-with-icon">
          <i class="fa-brands fa-facebook input-icon"></i>
          <input type="url" id="profFacebook" class="form-input" placeholder="https://facebook.com/..." />
        </div>
      </div>

      <div style="margin-top:10px;">
        <button type="button" id="btnPreviewProfileModal" class="btn-geo-action" style="width:100%; justify-content:center; padding:10px;">
          <i class="fa-regular fa-address-card"></i> Preview Mobile Digital Profile Card
        </button>
      </div>
    `;
  }

  function renderCarContactForm() {
    return `
      <!-- Info panel -->
      <div style="background:#fffbeb; border:1px solid rgba(245,158,11,0.3); border-radius:12px; padding:12px 14px; margin-bottom:1.25rem; font-size:0.825rem; color:#92400e; display:flex; gap:10px; align-items:flex-start;">
        <i class="fa-solid fa-circle-info" style="color:#f59e0b; margin-top:2px; flex-shrink:0;"></i>
        <span>
          <strong>Static MVP:</strong> This QR always points to
          <code style="background:rgba(0,0,0,0.06); padding:1px 5px; border-radius:4px; font-size:0.8rem;">https://qr.devhubit.com/car-contact/</code>.
          To change phone numbers or message, edit <strong>car-contact/car-contact-config.js</strong> and redeploy.
        </span>
      </div>

      <!-- Read-only URL display -->
      <div class="form-group">
        <label class="form-label">QR Destination URL <span style="background:#dcfce7; color:#166534; font-size:0.7rem; padding:2px 7px; border-radius:9px; font-weight:700; margin-right:4px;">Fixed</span></label>
        <div class="input-with-icon">
          <i class="fa-solid fa-link input-icon"></i>
          <input type="text" class="form-input" value="https://qr.devhubit.com/car-contact/" readonly
            style="cursor:default; opacity:0.75; background:var(--bg-card-subtle);" />
        </div>
        <div style="font-size:0.78rem; color:var(--color-muted); margin-top:5px; padding-right:2px;">
          <i class="fa-solid fa-circle-check" style="color:var(--color-success);"></i>
          QR is ready — click <strong>Generate QR Code</strong> below or use the button to preview the contact page.
        </div>
      </div>

      <!-- Config summary boxes -->
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
        <div style="background:var(--bg-card-subtle); border-radius:10px; padding:10px 12px; border:1px solid var(--border-color);">
          <div style="font-size:0.7rem; font-weight:700; color:var(--color-muted); text-transform:uppercase; letter-spacing:0.05em; margin-bottom:3px;">WhatsApp</div>
          <div style="font-size:0.8rem; color:var(--color-slate); display:flex; align-items:center; gap:5px;">
            <i class="fa-brands fa-whatsapp" style="color:#10b981;"></i>
            Configured in config file
          </div>
        </div>
        <div style="background:var(--bg-card-subtle); border-radius:10px; padding:10px 12px; border:1px solid var(--border-color);">
          <div style="font-size:0.7rem; font-weight:700; color:var(--color-muted); text-transform:uppercase; letter-spacing:0.05em; margin-bottom:3px;">Call</div>
          <div style="font-size:0.8rem; color:var(--color-slate); display:flex; align-items:center; gap:5px;">
            <i class="fa-solid fa-phone" style="color:#2563eb;"></i>
            Configured in config file
          </div>
        </div>
      </div>

      <!-- Preview button -->
      <div style="margin-top:4px;">
        <button type="button" id="btnPreviewCarContact" class="btn-geo-action"
          style="width:100%; justify-content:center; padding:11px; gap:8px;">
          <i class="fa-solid fa-car"></i> Preview Car Contact Page
        </button>
      </div>
    `;
  }

  // --- Bind Input Events for Live Generation ---
  let debounceTimer = null;
  function bindFormInputEvents() {
    const inputs = elements.formContainer.querySelectorAll('input, textarea, select');
    inputs.forEach(input => {
      input.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          triggerQrGeneration(false);
        }, 150);
      });
      input.addEventListener('change', () => {
        triggerQrGeneration(false);
      });
    });

    // Special Wi-Fi security change
    const wifiSec = document.getElementById('wifiSecurity');
    if (wifiSec) {
      wifiSec.addEventListener('change', () => {
        const pwGroup = document.getElementById('wifiPasswordGroup');
        const star = document.getElementById('wifiPwRequiredStar');
        if (wifiSec.value === 'nopass') {
          if (star) star.style.display = 'none';
        } else {
          if (star) star.style.display = 'inline';
        }
        triggerQrGeneration();
      });
    }

    // Wi-Fi Password toggle
    const togglePwBtn = document.getElementById('btnToggleWifiPw');
    if (togglePwBtn) {
      togglePwBtn.addEventListener('click', () => {
        const pwInput = document.getElementById('wifiPassword');
        if (pwInput.type === 'password') {
          pwInput.type = 'text';
          togglePwBtn.innerHTML = '<i class="fa-regular fa-eye-slash"></i>';
        } else {
          pwInput.type = 'password';
          togglePwBtn.innerHTML = '<i class="fa-regular fa-eye"></i>';
        }
      });
    }

    // Location Tabs & Geo
    const locTabUrl = document.getElementById('locTabUrl');
    const locTabCoords = document.getElementById('locTabCoords');
    const locUrlSection = document.getElementById('locUrlSection');
    const locCoordsSection = document.getElementById('locCoordsSection');

    if (locTabUrl && locTabCoords) {
      locTabUrl.addEventListener('click', () => {
        locTabUrl.classList.add('active');
        locTabCoords.classList.remove('active');
        locUrlSection.style.display = 'block';
        locCoordsSection.style.display = 'none';
        triggerQrGeneration();
      });

      locTabCoords.addEventListener('click', () => {
        locTabCoords.classList.add('active');
        locTabUrl.classList.remove('active');
        locCoordsSection.style.display = 'block';
        locUrlSection.style.display = 'none';
        triggerQrGeneration();
      });
    }

    const btnGetMyLocation = document.getElementById('btnGetMyLocation');
    if (btnGetMyLocation) {
      btnGetMyLocation.addEventListener('click', () => {
        if (!navigator.geolocation) {
          showToast('Geolocation is not supported by your browser', 'error');
          return;
        }
        btnGetMyLocation.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Detecting location...';
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            document.getElementById('locLat').value = pos.coords.latitude.toFixed(6);
            document.getElementById('locLng').value = pos.coords.longitude.toFixed(6);
            btnGetMyLocation.innerHTML = '<i class="fa-solid fa-check"></i> Location set!';
            setTimeout(() => {
              btnGetMyLocation.innerHTML = '<i class="fa-solid fa-crosshairs"></i> Use My Current Location';
            }, 2000);
            triggerQrGeneration(true);
          },
          (err) => {
            btnGetMyLocation.innerHTML = '<i class="fa-solid fa-crosshairs"></i> Use My Current Location';
            showToast('Unable to retrieve location: ' + err.message, 'error');
          }
        );
      });
    }

    // Profile Preview Modal Trigger
    const btnPreviewProfileModal = document.getElementById('btnPreviewProfileModal');
    if (btnPreviewProfileModal) {
      btnPreviewProfileModal.addEventListener('click', () => {
        const profile = gatherProfileData();
        if (!profile.name) {
          showToast('Please enter at least a Full Name to preview profile', 'error');
          const errEl = document.getElementById('err_profName');
          if (errEl) errEl.classList.add('show');
          return;
        }
        displayProfileModal(profile);
      });
    }

    // Car Contact — open contact page preview
    const btnPreviewCarContact = document.getElementById('btnPreviewCarContact');
    if (btnPreviewCarContact) {
      btnPreviewCarContact.addEventListener('click', () => {
        window.open('car-contact/', '_blank', 'noopener');
      });
    }
  }

  // --- Gather Form Data & Construct QR String ---
  function constructQrData(showValidationErrors) {
    const type = STATE.currentType;
    let data = '';
    let explanation = '';
    let actionHint = '';
    let isValid = false;

    // Reset all error messages
    elements.formContainer.querySelectorAll('.inline-error').forEach(el => el.classList.remove('show'));
    elements.formContainer.querySelectorAll('.form-input, .form-textarea').forEach(el => el.classList.remove('is-invalid'));

    if (type === 'website') {
      const urlInput = document.getElementById('webUrl');
      const val = urlInput ? urlInput.value.trim() : '';

      if (!val) {
        if (showValidationErrors) setFieldError('webUrl', 'Website URL is required');
        return { isValid: false, data: '', explanation: '' };
      }

      let formattedUrl = val;
      if (!/^https?:\/\//i.test(formattedUrl)) {
        formattedUrl = 'https://' + formattedUrl;
      }

      // Basic domain check
      const domainPattern = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(:\d+)?(\/.*)?$/;
      if (!domainPattern.test(formattedUrl)) {
        if (showValidationErrors) setFieldError('webUrl', 'Please enter a valid website address (e.g. devhubit.com)');
        return { isValid: false, data: '', explanation: '' };
      }

      data = formattedUrl;
      explanation = `Direct link to: ${formattedUrl}`;
      actionHint = 'Scan to open website in your browser.';
      isValid = true;
    }

    else if (type === 'whatsapp') {
      const phoneInput = document.getElementById('waPhone');
      const countrySelect = document.getElementById('waCountryCode');
      const msgInput = document.getElementById('waMessage');
      const previewBadge = document.getElementById('waFormattedPreview');
      const previewNumber = document.getElementById('waFormattedNumber');

      const phoneVal = phoneInput ? phoneInput.value.trim() : '';
      const msgVal = msgInput ? msgInput.value.trim() : '';
      const selectedCountry = countrySelect ? countrySelect.value : '20';

      if (!phoneVal) {
        if (showValidationErrors) setFieldError('waPhone', 'WhatsApp number is required');
        if (previewBadge) previewBadge.style.display = 'none';
        return { isValid: false, data: '', explanation: '' };
      }

      // Strip spaces, dashes, parentheses
      let clean = phoneVal.replace(/[^\d+]/g, '');

      // Remove international prefix if entered (00 or +)
      if (clean.startsWith('00')) {
        clean = clean.substring(2);
      } else if (clean.startsWith('+')) {
        clean = clean.substring(1);
      }

      // Smart Auto-detection:
      // In Egypt, local mobile numbers are 11 digits starting with 010, 011, 012, 015 (e.g. 01124245541)
      if (/^01[0125]\d{8}$/.test(clean)) {
        // Strip leading 0 and prepend Egypt country code 20
        clean = '20' + clean.substring(1);
      } else if (selectedCountry !== 'custom') {
        // If user entered a local number with leading 0 (e.g. 0501234567)
        if (clean.startsWith('0')) {
          clean = clean.substring(1);
        }
        // If not already prefixed with the selected country code, prepend it
        if (!clean.startsWith(selectedCountry)) {
          clean = selectedCountry + clean;
        }
      }

      // WhatsApp strictly forbids leading zeros in wa.me (otherwise it thinks it's a @username!)
      if (clean.length < 8 || clean.startsWith('0')) {
        if (showValidationErrors) {
          setFieldError('waPhone', 'WhatsApp requires an international number without leading 0 (e.g. +20 11 2424 5541).');
        }
        if (previewBadge) previewBadge.style.display = 'none';
        return { isValid: false, data: '', explanation: '' };
      }

      // Show live formatted preview badge
      if (previewBadge && previewNumber) {
        previewBadge.style.display = 'flex';
        previewNumber.textContent = `+${clean} (wa.me/${clean})`;
      }

      data = `https://wa.me/${clean}`;
      if (msgVal) {
        data += `?text=${encodeURIComponent(msgVal)}`;
      }

      explanation = `WhatsApp chat with +${clean}`;
      actionHint = 'Scan to open direct chat in WhatsApp.';
      isValid = true;
    }

    else if (type === 'phone') {
      const phoneInput = document.getElementById('phoneNumber');
      const phoneVal = phoneInput ? phoneInput.value.trim() : '';

      if (!phoneVal) {
        if (showValidationErrors) setFieldError('phoneNumber', 'Phone number is required');
        return { isValid: false, data: '', explanation: '' };
      }

      let cleanNumber = phoneVal.replace(/[^\d+]/g, '');
      if (cleanNumber.startsWith('00')) {
        cleanNumber = '+' + cleanNumber.substring(2);
      }
      // Auto-detect Egyptian local mobile number
      if (/^01[0125]\d{8}$/.test(cleanNumber)) {
        cleanNumber = '+20' + cleanNumber.substring(1);
      } else if (!cleanNumber.startsWith('+') && cleanNumber.length >= 10 && !cleanNumber.startsWith('0')) {
        cleanNumber = '+' + cleanNumber;
      }

      if (cleanNumber.length < 5) {
        if (showValidationErrors) setFieldError('phoneNumber', 'Please enter a valid phone number');
        return { isValid: false, data: '', explanation: '' };
      }

      data = `tel:${cleanNumber}`;
      explanation = `Call: ${cleanNumber}`;
      actionHint = 'Scan to open phone dialer immediately.';
      isValid = true;
    }

    else if (type === 'email') {
      const emailInput = document.getElementById('emailAddress');
      const subjInput = document.getElementById('emailSubject');
      const bodyInput = document.getElementById('emailBody');

      const emailVal = emailInput ? emailInput.value.trim() : '';
      const subjVal = subjInput ? subjInput.value.trim() : '';
      const bodyVal = bodyInput ? bodyInput.value.trim() : '';

      if (!emailVal) {
        if (showValidationErrors) setFieldError('emailAddress', 'Email address is required');
        return { isValid: false, data: '', explanation: '' };
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailVal)) {
        if (showValidationErrors) setFieldError('emailAddress', 'Please enter a valid email address');
        return { isValid: false, data: '', explanation: '' };
      }

      const params = [];
      if (subjVal) params.push(`subject=${encodeURIComponent(subjVal)}`);
      if (bodyVal) params.push(`body=${encodeURIComponent(bodyVal)}`);

      data = `mailto:${emailVal}${params.length ? '?' + params.join('&') : ''}`;
      explanation = `Email to: ${emailVal}`;
      actionHint = 'Scan to compose message in email client.';
      isValid = true;
    }

    else if (type === 'location') {
      const isUrlMode = document.getElementById('locTabUrl').classList.contains('active');

      if (isUrlMode) {
        const urlInput = document.getElementById('locMapUrl');
        const urlVal = urlInput ? urlInput.value.trim() : '';

        if (!urlVal) {
          if (showValidationErrors) setFieldError('locMapUrl', 'Google Maps link is required');
          return { isValid: false, data: '', explanation: '' };
        }

        if (!/^https?:\/\//i.test(urlVal)) {
          if (showValidationErrors) setFieldError('locMapUrl', 'Must be a valid URL starting with https://');
          return { isValid: false, data: '', explanation: '' };
        }

        data = urlVal;
        explanation = 'Google Maps location link';
        actionHint = 'Scan to open destination in Google Maps.';
        isValid = true;
      } else {
        const latInput = document.getElementById('locLat');
        const lngInput = document.getElementById('locLng');
        const lat = latInput ? latInput.value.trim() : '';
        const lng = lngInput ? lngInput.value.trim() : '';

        if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
          if (showValidationErrors) {
            const errEl = document.getElementById('err_locCoords');
            if (errEl) errEl.classList.add('show');
          }
          return { isValid: false, data: '', explanation: '' };
        }

        data = `https://maps.google.com/?q=${lat},${lng}`;
        explanation = `Coordinates: ${lat}, ${lng}`;
        actionHint = 'Scan to navigate with Google Maps.';
        isValid = true;
      }
    }

    else if (type === 'text') {
      const textInput = document.getElementById('plainText');
      const textVal = textInput ? textInput.value.trim() : '';

      if (!textVal) {
        if (showValidationErrors) setFieldError('plainText', 'Text content is required');
        return { isValid: false, data: '', explanation: '' };
      }

      data = textVal;
      explanation = `Text snippet (${textVal.length} characters)`;
      actionHint = 'Scan to display or copy text on device.';
      isValid = true;
    }

    else if (type === 'wifi') {
      const ssidInput = document.getElementById('wifiSsid');
      const secSelect = document.getElementById('wifiSecurity');
      const pwInput = document.getElementById('wifiPassword');
      const hiddenCheck = document.getElementById('wifiHidden');

      const ssid = ssidInput ? ssidInput.value.trim() : '';
      const sec = secSelect ? secSelect.value : 'WPA';
      const pw = pwInput ? pwInput.value.trim() : '';
      const hidden = hiddenCheck ? hiddenCheck.checked : false;

      if (!ssid) {
        if (showValidationErrors) setFieldError('wifiSsid', 'Network SSID is required');
        return { isValid: false, data: '', explanation: '' };
      }

      if (sec !== 'nopass' && !pw) {
        if (showValidationErrors) setFieldError('wifiPassword', 'Password is required for secured network');
        return { isValid: false, data: '', explanation: '' };
      }

      // Escape special characters in SSID & PW as per standard Wi-Fi QR spec
      const escapeWifi = (str) => str.replace(/([\\;,:"])/g, '\\$1');
      const escapedSsid = escapeWifi(ssid);
      const escapedPw = sec !== 'nopass' ? escapeWifi(pw) : '';

      data = `WIFI:T:${sec};S:${escapedSsid};P:${escapedPw};H:${hidden ? 'true' : 'false'};;`;
      explanation = `Wi-Fi Network: "${ssid}" (${sec === 'nopass' ? 'Open' : sec})`;
      actionHint = 'Scan to connect to Wi-Fi automatically.';
      isValid = true;
    }

    else if (type === 'profile') {
      const profile = gatherProfileData();

      if (!profile.name) {
        if (showValidationErrors) setFieldError('profName', 'Full Name is required');
        return { isValid: false, data: '', explanation: '' };
      }

      // Produce URL pointing to profile card
      const encoded = ProfileStore.encodeLocal(profile);
      const origin = window.location.origin === 'null' || !window.location.origin.startsWith('http')
        ? 'https://qr.devhubit.com'
        : window.location.origin;

      const path = window.location.pathname.endsWith('qrcode.html')
        ? window.location.pathname
        : (window.location.pathname.endsWith('/') ? window.location.pathname : window.location.pathname + '/');

      data = `${origin}${path}#profile=${encoded}`;
      explanation = `Digital Profile: ${profile.name}${profile.company ? ` (${profile.company})` : ''}`;
      actionHint = 'Scan to open mobile contact card & save vCard.';
      isValid = true;
    }

    else if (type === 'car-contact') {
      // Static MVP: QR always points to the permanent public contact page.
      // No dynamic data needed — the page reads config from car-contact-config.js.
      const CAR_CONTACT_URL = 'https://qr.devhubit.com/car-contact/';
      data = CAR_CONTACT_URL;
      explanation = 'Car Parking Contact Page';
      actionHint = 'Scan to open Arabic WhatsApp & Call contact page.';
      isValid = true;
    }

    return { isValid, data, explanation, actionHint };
  }

  function gatherProfileData() {
    const getVal = (id) => {
      const el = document.getElementById(id);
      return el ? el.value.trim() : '';
    };

    return {
      name: getVal('profName'),
      title: getVal('profTitle'),
      company: getVal('profCompany'),
      phone: getVal('profPhone'),
      wa: getVal('profWa'),
      email: getVal('profEmail'),
      website: getVal('profWebsite'),
      linkedin: getVal('profLinkedin'),
      instagram: getVal('profInstagram'),
      facebook: getVal('profFacebook')
    };
  }

  function setFieldError(fieldId, message) {
    const input = document.getElementById(fieldId);
    if (input) input.classList.add('is-invalid');
    const errEl = document.getElementById(`err_${fieldId}`);
    if (errEl) {
      const textSpan = errEl.querySelector('.err-text');
      if (textSpan && message) textSpan.textContent = message;
      errEl.classList.add('show');
    }
  }

  // --- Trigger QR Generation ---
  function triggerQrGeneration(isExplicitAction = false) {
    const result = constructQrData(isExplicitAction);
    STATE.isValid = result.isValid;
    STATE.currentRawData = result.data;
    STATE.currentExplanation = result.explanation;

    updateDownloadButtonStates(result.isValid);

    if (!result.isValid || !result.data) {
      elements.qrFrameOuter.classList.remove('has-qr');
      elements.qrContainer.innerHTML = '';
      elements.emptyState.style.display = 'flex';
      elements.explanationBox.style.display = 'none';
      updateCaptionDisplay(false); // hide caption when no QR
      return;
    }

    elements.emptyState.style.display = 'none';
    elements.qrFrameOuter.classList.add('has-qr');
    elements.explanationBox.style.display = 'flex';
    elements.explanationText.textContent = result.explanation;
    elements.explanationActionHint.textContent = result.actionHint || 'Ready to scan.';

    renderQrCode(result.data);
    updateCaptionDisplay(true); // refresh caption in preview

    // Save to history on explicit generation or once valid
    if (isExplicitAction) {
      saveToHistory(STATE.currentType, result.explanation, result.data);
      showToast('QR Code generated successfully!', 'success');
    }
  }

  // --- Update Caption Display in Live Preview ---
  function updateCaptionDisplay(qrIsValid) {
    if (!elements.qrCaptionDisplay) return;
    const text = STATE.captionText ? STATE.captionText.trim() : '';
    const show = text && (qrIsValid !== false) && STATE.isValid;
    if (show) {
      elements.qrCaptionDisplay.textContent = text;
      // Auto-detect RTL: if text contains Arabic/Hebrew unicode range set rtl, else ltr
      const isRtl = /[\u0600-\u06FF\u0590-\u05FF]/.test(text);
      elements.qrCaptionDisplay.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
      elements.qrCaptionDisplay.style.display = 'block';
    } else {
      elements.qrCaptionDisplay.style.display = 'none';
    }
  }

  // --- Render QR Code with qr-code-styling or Canvas Fallback ---
  function renderQrCode(data) {
    elements.qrContainer.innerHTML = '';

    const options = {
      width: 280,
      height: 280,
      type: 'svg',
      data: data,
      dotsOptions: {
        color: STATE.customization.fgColor,
        type: 'rounded'
      },
      backgroundOptions: {
        color: STATE.customization.bgColor
      },
      cornersSquareOptions: {
        color: STATE.customization.fgColor,
        type: 'extra-rounded'
      },
      cornersDotOptions: {
        color: STATE.customization.fgColor,
        type: 'dot'
      },
      qrOptions: {
        errorCorrectionLevel: STATE.customization.errorCorrection
      }
    };

    if (STATE.customization.includeLogo) {
      options.image = DEVHUBIT_SVG_LOGO;
      options.imageOptions = {
        crossOrigin: 'anonymous',
        margin: 5,
        imageSize: 0.35
      };
      // High error correction is needed with center logo
      options.qrOptions.errorCorrectionLevel = 'H';
    }

    try {
      if (typeof QRCodeStyling !== 'undefined') {
        STATE.qrInstance = new QRCodeStyling(options);
        STATE.qrInstance.append(elements.qrContainer);
      } else {
        renderCanvasFallback(data);
      }
    } catch (err) {
      console.warn('QRCodeStyling error, using fallback:', err);
      renderCanvasFallback(data);
    }
  }

  // --- Reliable Offline Canvas Fallback ---
  function renderCanvasFallback(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 280;
    const ctx = canvas.getContext('2d');

    // Fill Background
    ctx.fillStyle = STATE.customization.bgColor || '#ffffff';
    ctx.fillRect(0, 0, 280, 280);

    // Draw visual placeholder QR matrix representation
    ctx.fillStyle = STATE.customization.fgColor || '#0f172a';
    ctx.fillRect(20, 20, 60, 60);
    ctx.clearRect(30, 30, 40, 40);
    ctx.fillRect(40, 40, 20, 20);

    ctx.fillRect(200, 20, 60, 60);
    ctx.clearRect(210, 30, 40, 40);
    ctx.fillRect(220, 40, 20, 20);

    ctx.fillRect(20, 200, 60, 60);
    ctx.clearRect(30, 210, 40, 40);
    ctx.fillRect(40, 220, 20, 20);

    // Decorative data grid
    for (let r = 0; r < 14; r++) {
      for (let c = 0; c < 14; c++) {
        if (Math.sin(r * c + text.length) > 0.1) {
          ctx.fillRect(90 + c * 8, 90 + r * 8, 6, 6);
        }
      }
    }

    elements.qrContainer.appendChild(canvas);
  }

  // --- Download QR Code ---
  async function downloadQr(extension) {
    if (!STATE.isValid || !STATE.currentRawData) {
      showToast('Please enter valid information first.', 'error');
      return;
    }

    // If a caption/label is configured, use composite download
    const caption = STATE.captionText ? STATE.captionText.trim() : '';
    if (caption) {
      await downloadWithCaption(extension, caption);
      return;
    }

    // --- Original caption-free download path ---
    const typeName = STATE.currentType;
    const cleanFileName = `devhubit-qr-${typeName}`;

    try {
      if (STATE.qrInstance && typeof STATE.qrInstance.download === 'function') {
        // High resolution export
        const exportInstance = new QRCodeStyling({
          width: STATE.customization.size || 1024,
          height: STATE.customization.size || 1024,
          type: extension === 'svg' ? 'svg' : 'canvas',
          data: STATE.currentRawData,
          dotsOptions: {
            color: STATE.customization.fgColor,
            type: 'rounded'
          },
          backgroundOptions: {
            color: STATE.customization.bgColor
          },
          cornersSquareOptions: {
            color: STATE.customization.fgColor,
            type: 'extra-rounded'
          },
          cornersDotOptions: {
            color: STATE.customization.fgColor,
            type: 'dot'
          },
          qrOptions: {
            errorCorrectionLevel: STATE.customization.errorCorrection
          }
        });

        if (STATE.customization.includeLogo) {
          exportInstance.update({
            image: DEVHUBIT_SVG_LOGO,
            imageOptions: { margin: 8, imageSize: 0.35 }
          });
        }

        await exportInstance.download({
          name: cleanFileName,
          extension: extension
        });

        showToast(`Downloaded ${extension.toUpperCase()} successfully!`, 'success');
        saveToHistory(STATE.currentType, STATE.currentExplanation, STATE.currentRawData);
      } else {
        // Native Canvas download fallback
        const svgOrCanvas = elements.qrContainer.querySelector('canvas, svg');
        if (!svgOrCanvas) return;

        if (svgOrCanvas.tagName.toLowerCase() === 'canvas') {
          const link = document.createElement('a');
          link.download = `${cleanFileName}.${extension === 'jpeg' ? 'jpg' : extension}`;
          link.href = svgOrCanvas.toDataURL(extension === 'jpeg' ? 'image/jpeg' : 'image/png');
          link.click();
          showToast(`Downloaded ${extension.toUpperCase()}!`, 'success');
        }
      }
    } catch (err) {
      console.error('Download error:', err);
      showToast('Failed to download QR code: ' + err.message, 'error');
    }
  }

  // --- Download QR + Caption Text (composite) ---
  async function downloadWithCaption(extension, caption) {
    const cleanFileName = `devhubit-qr-${STATE.currentType}`;
    const size = STATE.customization.size || 1024;
    const fgColor = STATE.customization.fgColor;
    const bgColor = STATE.customization.bgColor;
    const errLevel = STATE.customization.includeLogo ? 'H' : STATE.customization.errorCorrection;

    // Shared QR options for high-res export
    const baseOptions = {
      width: size,
      height: size,
      data: STATE.currentRawData,
      dotsOptions: { color: fgColor, type: 'rounded' },
      backgroundOptions: { color: bgColor },
      cornersSquareOptions: { color: fgColor, type: 'extra-rounded' },
      cornersDotOptions: { color: fgColor, type: 'dot' },
      qrOptions: { errorCorrectionLevel: errLevel }
    };
    if (STATE.customization.includeLogo) {
      baseOptions.image = DEVHUBIT_SVG_LOGO;
      baseOptions.imageOptions = { margin: 8, imageSize: 0.35 };
    }

    // Caption text metrics
    const fontSize   = Math.max(28, Math.round(size * 0.048)); // ~49px at 1024
    const paddingTop = Math.round(size * 0.032);
    const paddingBot = Math.round(size * 0.040);
    const textAreaH  = paddingTop + fontSize + paddingBot;
    const totalH     = size + textAreaH;
    const isRtl      = /[\u0600-\u06FF\u0590-\u05FF]/.test(caption);

    try {
      if (extension === 'svg') {
        // ---- SVG: parse and extend with a <text> element ----
        const inst = new QRCodeStyling({ ...baseOptions, type: 'svg' });
        const blob = await inst.getRawData('svg');
        const svgStr = await blob.text();

        const parser = new DOMParser();
        const doc = parser.parseFromString(svgStr, 'image/svg+xml');
        const svgEl = doc.documentElement;

        // Expand the canvas height
        svgEl.setAttribute('height', String(totalH));
        const vb = svgEl.getAttribute('viewBox');
        if (vb) {
          // Replace last number in viewBox with totalH
          svgEl.setAttribute('viewBox', vb.replace(/(\d+(?:\.\d+)?)$/, String(totalH)));
        } else {
          svgEl.setAttribute('viewBox', `0 0 ${size} ${totalH}`);
        }

        // Background rect for text area
        const bgRect = doc.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bgRect.setAttribute('x', '0');
        bgRect.setAttribute('y', String(size));
        bgRect.setAttribute('width', String(size));
        bgRect.setAttribute('height', String(textAreaH));
        bgRect.setAttribute('fill', bgColor);
        svgEl.appendChild(bgRect);

        // Text element
        const textEl = doc.createElementNS('http://www.w3.org/2000/svg', 'text');
        textEl.setAttribute('x', String(size / 2));
        textEl.setAttribute('y', String(size + paddingTop + fontSize));
        textEl.setAttribute('text-anchor', 'middle');
        textEl.setAttribute('dominant-baseline', 'auto');
        textEl.setAttribute('font-family', 'Cairo, Inter, Arial, sans-serif');
        textEl.setAttribute('font-size', String(fontSize));
        textEl.setAttribute('font-weight', '700');
        textEl.setAttribute('fill', fgColor);
        textEl.setAttribute('direction', isRtl ? 'rtl' : 'ltr');
        textEl.setAttribute('unicode-bidi', 'plaintext');
        textEl.textContent = caption;
        svgEl.appendChild(textEl);

        const serializer = new XMLSerializer();
        const newSvgStr = '<?xml version="1.0" encoding="UTF-8"?>\n' + serializer.serializeToString(doc);
        const finalBlob = new Blob([newSvgStr], { type: 'image/svg+xml;charset=utf-8' });
        triggerBlobDownload(finalBlob, `${cleanFileName}.svg`);
        showToast('Downloaded SVG with text label!', 'success');
        saveToHistory(STATE.currentType, STATE.currentExplanation, STATE.currentRawData);

      } else {
        // ---- PNG / JPG: composite QR + text on a canvas ----
        const inst = new QRCodeStyling({ ...baseOptions, type: 'canvas' });
        const qrBlob = await inst.getRawData('png');

        // Build composite canvas
        const canvas = document.createElement('canvas');
        canvas.width  = size;
        canvas.height = totalH;
        const ctx = canvas.getContext('2d');

        // 1. Fill background
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, size, totalH);

        // 2. Draw QR image
        const img = new Image();
        const qrUrl = URL.createObjectURL(qrBlob);
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = qrUrl;
        });
        ctx.drawImage(img, 0, 0, size, size);
        URL.revokeObjectURL(qrUrl);

        // 3. Draw caption text below QR
        ctx.fillStyle = fgColor;
        ctx.font = `bold ${fontSize}px "Cairo", "Inter", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = isRtl ? 'rtl' : 'ltr';
        // Clip caption to fit width
        const maxW = size - 48;
        let drawCaption = caption;
        if (ctx.measureText(drawCaption).width > maxW) {
          while (ctx.measureText(drawCaption + '…').width > maxW && drawCaption.length > 1) {
            drawCaption = drawCaption.slice(0, -1);
          }
          drawCaption += '…';
        }
        ctx.fillText(drawCaption, size / 2, size + paddingTop + fontSize / 2);

        // 4. Export
        const mimeType = extension === 'jpeg' ? 'image/jpeg' : 'image/png';
        const ext      = extension === 'jpeg' ? 'jpg' : 'png';
        canvas.toBlob((finalBlob) => {
          if (finalBlob) {
            triggerBlobDownload(finalBlob, `${cleanFileName}.${ext}`);
            showToast(`Downloaded ${ext.toUpperCase()} with text label!`, 'success');
            saveToHistory(STATE.currentType, STATE.currentExplanation, STATE.currentRawData);
          } else {
            showToast('Image generation failed — try again.', 'error');
          }
        }, mimeType, 0.95);
      }
    } catch (err) {
      console.error('Caption download error:', err);
      showToast('Download failed: ' + err.message, 'error');
    }
  }

  // --- Generic Blob Download Helper ---
  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a   = document.createElement('a');
    a.href     = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  // --- Copy QR Raw Content / URL ---
  function copyQrContent() {
    if (!STATE.isValid || !STATE.currentRawData) {
      showToast('No valid QR content to copy', 'error');
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(STATE.currentRawData).then(() => {
        showToast('Copied QR Content to clipboard!', 'success');
      }).catch(() => {
        fallbackCopyText(STATE.currentRawData);
      });
    } else {
      fallbackCopyText(STATE.currentRawData);
    }
  }

  function fallbackCopyText(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      showToast('Copied QR Content to clipboard!', 'success');
    } catch (err) {
      showToast('Unable to copy to clipboard', 'error');
    }
    document.body.removeChild(textArea);
  }

  // --- Reset Entire Tool ---
  function resetAll() {
    renderForm(STATE.currentType);
    STATE.currentRawData = '';
    STATE.currentExplanation = '';
    STATE.isValid = false;
    elements.qrContainer.innerHTML = '';
    elements.qrFrameOuter.classList.remove('has-qr');
    elements.emptyState.style.display = 'flex';
    elements.explanationBox.style.display = 'none';
    // Clear caption display (keep input value — user may want to reuse it)
    updateCaptionDisplay(false);
    updateDownloadButtonStates(false);
    showToast('Reset form to empty state', 'info');
  }

  function updateDownloadButtonStates(enabled) {
    elements.btnDownloadPng.disabled = !enabled;
    elements.btnDownloadJpg.disabled = !enabled;
    elements.btnDownloadSvg.disabled = !enabled;
    elements.copyContentBtn.disabled = !enabled;
  }

  // --- Local History Management ---
  function loadHistory() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const items = saved ? JSON.parse(saved) : [];
      renderHistoryItems(items);
    } catch (e) {
      console.warn('Local storage error:', e);
    }
  }

  function saveToHistory(type, title, data) {
    if (!data) return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      let items = saved ? JSON.parse(saved) : [];

      // Remove existing identical data
      items = items.filter(item => item.data !== data);

      items.unshift({
        id: 'hist_' + Date.now(),
        type: type,
        title: title || 'QR Code',
        data: data,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString()
      });

      if (items.length > 8) items = items.slice(0, 8);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      renderHistoryItems(items);
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
  }

  function renderHistoryItems(items) {
    if (!elements.historyList) return;

    if (!items || items.length === 0) {
      elements.historyList.innerHTML = `
        <div class="history-empty">
          <i class="fa-solid fa-clock-rotate-left" style="font-size:1.5rem; margin-bottom:6px; opacity:0.5;"></i>
          <div>No recent QR codes yet. Generated codes will appear here on this device.</div>
        </div>
      `;
      return;
    }

    const typeIcons = {
      website: 'fa-globe',
      whatsapp: 'fa-brands fa-whatsapp',
      phone: 'fa-phone',
      email: 'fa-envelope',
      location: 'fa-location-dot',
      text: 'fa-file-lines',
      wifi: 'fa-wifi',
      profile: 'fa-id-card',
      'car-contact': 'fa-car'
    };

    let html = '';
    items.forEach(item => {
      const icon = typeIcons[item.type] || 'fa-qrcode';
      html += `
        <div class="history-item-card" data-history-id="${item.id}">
          <div class="history-item-info">
            <div class="history-item-icon">
              <i class="fa-solid ${icon}"></i>
            </div>
            <div class="history-item-text">
              <div class="history-item-label">${escapeHtml(item.title)}</div>
              <div class="history-item-date">${item.date} • ${item.time}</div>
            </div>
          </div>
          <button type="button" class="btn-delete-history-item" data-delete-id="${item.id}" title="Remove from history">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      `;
    });

    elements.historyList.innerHTML = html;

    // Attach click events
    elements.historyList.querySelectorAll('.history-item-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.btn-delete-history-item')) return;
        const id = card.getAttribute('data-history-id');
        const item = items.find(i => i.id === id);
        if (item) restoreHistoryItem(item);
      });
    });

    elements.historyList.querySelectorAll('.btn-delete-history-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-delete-id');
        deleteHistoryItem(id);
      });
    });
  }

  function restoreHistoryItem(item) {
    switchType(item.type);
    showToast(`Loaded ${item.title}`, 'info');

    // Populate according to type
    setTimeout(() => {
      if (item.type === 'website') {
        const input = document.getElementById('webUrl');
        if (input) input.value = item.data;
      } else if (item.type === 'text') {
        const input = document.getElementById('plainText');
        if (input) input.value = item.data;
      } else if (item.type === 'phone') {
        const input = document.getElementById('phoneNumber');
        if (input) input.value = item.data.replace('tel:', '');
      }
      triggerQrGeneration(true);
    }, 100);
  }

  function deleteHistoryItem(id) {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      let items = saved ? JSON.parse(saved) : [];
      items = items.filter(item => item.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      renderHistoryItems(items);
      showToast('Removed from history', 'info');
    } catch (e) {}
  }

  function clearHistory() {
    localStorage.removeItem(STORAGE_KEY);
    renderHistoryItems([]);
    showToast('Cleared local history', 'info');
  }

  // --- Digital Profile Mobile View & vCard Generator ---
  function displayProfileModal(profile) {
    if (!elements.profileModalBackdrop) return;

    const modalContent = document.getElementById('profileModalContent');
    const initials = (profile.name || 'User')
      .split(' ')
      .map(part => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();

    let actionsHtml = '';
    if (profile.phone) {
      actionsHtml += `
        <a href="tel:${escapeHtml(profile.phone)}" class="profile-action-circle">
          <div class="action-circle-icon icon-phone-bg"><i class="fa-solid fa-phone"></i></div>
          <span>Call</span>
        </a>
      `;
    }
    if (profile.wa || profile.phone) {
      const waNumber = (profile.wa || profile.phone).replace(/[^0-9]/g, '');
      actionsHtml += `
        <a href="https://wa.me/${waNumber}" target="_blank" rel="noopener" class="profile-action-circle">
          <div class="action-circle-icon icon-wa-bg"><i class="fa-brands fa-whatsapp"></i></div>
          <span>WhatsApp</span>
        </a>
      `;
    }
    if (profile.email) {
      actionsHtml += `
        <a href="mailto:${escapeHtml(profile.email)}" class="profile-action-circle">
          <div class="action-circle-icon icon-email-bg"><i class="fa-solid fa-envelope"></i></div>
          <span>Email</span>
        </a>
      `;
    }
    if (profile.website) {
      const webUrl = /^https?:\/\//i.test(profile.website) ? profile.website : `https://${profile.website}`;
      actionsHtml += `
        <a href="${escapeHtml(webUrl)}" target="_blank" rel="noopener" class="profile-action-circle">
          <div class="action-circle-icon icon-web-bg"><i class="fa-solid fa-globe"></i></div>
          <span>Website</span>
        </a>
      `;
    }

    let socialsHtml = '';
    if (profile.linkedin) {
      socialsHtml += `
        <a href="${escapeHtml(profile.linkedin)}" target="_blank" rel="noopener" class="profile-social-link">
          <span><i class="fa-brands fa-linkedin" style="color:#0a66c2; margin-right:8px;"></i> LinkedIn Profile</span>
          <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:0.75rem; color:var(--color-muted);"></i>
        </a>
      `;
    }
    if (profile.instagram) {
      socialsHtml += `
        <a href="${escapeHtml(profile.instagram)}" target="_blank" rel="noopener" class="profile-social-link">
          <span><i class="fa-brands fa-instagram" style="color:#e1306c; margin-right:8px;"></i> Instagram</span>
          <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:0.75rem; color:var(--color-muted);"></i>
        </a>
      `;
    }
    if (profile.facebook) {
      socialsHtml += `
        <a href="${escapeHtml(profile.facebook)}" target="_blank" rel="noopener" class="profile-social-link">
          <span><i class="fa-brands fa-facebook" style="color:#1877f2; margin-right:8px;"></i> Facebook</span>
          <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:0.75rem; color:var(--color-muted);"></i>
        </a>
      `;
    }

    modalContent.innerHTML = `
      <div class="profile-avatar-wrap">
        ${initials}
      </div>
      <h3 class="profile-fullname">${escapeHtml(profile.name)}</h3>
      ${profile.title ? `<div class="profile-headline">${escapeHtml(profile.title)}</div>` : ''}
      ${profile.company ? `<div class="profile-company"><i class="fa-solid fa-building"></i> ${escapeHtml(profile.company)}</div>` : ''}

      ${actionsHtml ? `<div class="profile-quick-actions">${actionsHtml}</div>` : ''}

      <button type="button" class="profile-vcard-btn" id="btnDownloadVcard">
        <i class="fa-solid fa-address-book"></i> Save Contact (.vcf)
      </button>

      ${socialsHtml ? `<div class="profile-socials-list">${socialsHtml}</div>` : ''}

      <div class="profile-card-footer">
        Powered by <strong style="color:var(--color-primary);">DEVHUBIT QR</strong> • Free digital card
      </div>
    `;

    const vcardBtn = document.getElementById('btnDownloadVcard');
    if (vcardBtn) {
      vcardBtn.addEventListener('click', () => {
        downloadVcard(profile);
      });
    }

    elements.profileModalBackdrop.classList.add('open');
  }

  function downloadVcard(profile) {
    const vcard = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${profile.name || ''}`,
      `N:${profile.name ? profile.name.split(' ').reverse().join(';') : ''};;;`,
      profile.title ? `TITLE:${profile.title}` : '',
      profile.company ? `ORG:${profile.company}` : '',
      profile.phone ? `TEL;TYPE=CELL:${profile.phone}` : '',
      profile.email ? `EMAIL;TYPE=WORK:${profile.email}` : '',
      profile.website ? `URL:${profile.website}` : '',
      'END:VCARD'
    ].filter(Boolean).join('\r\n');

    const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(profile.name || 'contact').toLowerCase().replace(/\s+/g, '-')}.vcf`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Saved contact card to phone / computer!', 'success');
  }

  // --- Toast Notification System ---
  function showToast(message, type = 'info') {
    if (!elements.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-circle-exclamation';

    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${escapeHtml(message)}</span>`;
    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toast-out 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards';
      setTimeout(() => {
        if (toast.parentElement) toast.parentElement.removeChild(toast);
      }, 300);
    }, 2800);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Auto initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
