import { preorderIssue } from '../src/data/preorder-policy.js';

const MAX = {
  name: 120,
  email: 180,
  phone: 40,
  pickupDate: 32,
  pickupTime: 80,
  orderType: 120,
  orderDetails: 2400,
  occasion: 180,
  allergyNotes: 1200,
  fulfillment: 80,
  notes: 1600,
};

const EMAIL_KEYS = ['CF_ACCOUNT_ID', 'CF_EMAIL_API_TOKEN', 'PREORDER_FROM', 'PREORDER_TO'];

function value(formData, key) {
  const raw = formData.get(key);
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, MAX[key] || 500);
}

function escapeHtml(input) {
  return input.replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  })[char]);
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function isLocalRequest(request) {
  const host = new URL(request.url).hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

async function handlePreorder(request, env) {
  if (request.method !== 'POST') {
    return json({ ok: false, code: 'METHOD_NOT_ALLOWED', message: 'Use the pre-order form to submit a request.' }, 405);
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return json({ ok: false, code: 'INVALID_FORM', message: 'Please submit the completed form again.' }, 400);
  }

  // A honeypot hit is never a delivered request. Keep the response innocuous
  // to automated senders, but signal accepted:false for a legitimate browser.
  if (value(formData, 'companyWebsite')) {
    return json({ ok: true, accepted: false, code: 'FILTERED' });
  }

  const submission = {
    name: value(formData, 'name'),
    email: value(formData, 'email'),
    phone: value(formData, 'phone'),
    pickupDate: value(formData, 'pickupDate'),
    pickupTime: value(formData, 'pickupTime'),
    orderType: value(formData, 'orderType'),
    orderDetails: value(formData, 'orderDetails'),
    occasion: value(formData, 'occasion'),
    allergyNotes: value(formData, 'allergyNotes'),
    fulfillment: value(formData, 'fulfillment'),
    notes: value(formData, 'notes'),
    confirmation: value(formData, 'confirmation'),
  };

  if (!submission.name || !submission.email || !submission.pickupDate || !submission.orderDetails || submission.confirmation !== 'yes') {
    return json({ ok: false, code: 'REQUIRED_FIELDS', message: 'Please complete the required fields.' }, 400);
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submission.email)) {
    return json({ ok: false, code: 'INVALID_EMAIL', message: 'Please enter a valid email address.' }, 400);
  }

  // Enforce the same rules for cached forms and direct submissions before any send.
  const issue = preorderIssue({
    ...submission,
    holiday: [value(formData, 'holiday'), ...new URL(request.url).searchParams.getAll('holiday')].join(' '),
  });
  if (issue) return json({ ok: false, accepted: false, ...issue }, 400);

  // Explicit local-only smoke mode. No message is sent, and the browser
  // identifies the outcome as a simulation rather than a submitted request.
  // This flag cannot enable simulation on the public domain.
  if (isLocalRequest(request) && env.PREORDER_DEV_MODE === 'simulate') {
    return json({ ok: true, accepted: false, simulated: true, code: 'LOCAL_SIMULATION' });
  }

  const missingKeys = EMAIL_KEYS.filter((key) => !env[key]);
  if (missingKeys.length) {
    console.error('Preorder email configuration missing:', missingKeys.join(', '));
    if (isLocalRequest(request)) {
      return json({
        ok: false,
        code: 'LOCAL_EMAIL_CONFIG_MISSING',
        message: 'Local preview has no email-sending configuration. Use the local simulation setup or test the deployed site.',
      }, 503);
    }
    return json({
      ok: false,
      code: 'EMAIL_CONFIG_MISSING',
      message: 'The pre-order form is temporarily unavailable.',
    }, 503);
  }

  const { CF_ACCOUNT_ID, CF_EMAIL_API_TOKEN, PREORDER_FROM, PREORDER_TO } = env;
  const subject = `Pre-order request — ${submission.name} — ${submission.pickupDate}`;
  const fields = [
    ['Name', submission.name],
    ['Customer email', submission.email],
    ['Phone', submission.phone || 'Not provided'],
    ['Preferred pickup date', submission.pickupDate],
    ['Preferred pickup time', submission.pickupTime || 'Not provided'],
    ['Order type', submission.orderType || 'Not specified'],
    ['Fulfillment', submission.fulfillment || 'Pickup'],
    ['Event / company / occasion', submission.occasion || 'Not provided'],
    ['Order details', submission.orderDetails],
    ['Allergy / dietary notes', submission.allergyNotes || 'None provided'],
    ['Other notes', submission.notes || 'None provided'],
  ];

  const text = fields.map(([label, content]) => `${label}:\n${content}`).join('\n\n');
  const html = `
    <h1>New Salty Blonde pre-order request</h1>
    ${fields.map(([label, content]) => `<p><strong>${escapeHtml(label)}</strong><br>${escapeHtml(content).replace(/\n/g, '<br>')}</p>`).join('')}
    <hr>
    <p>This submission is a request only and has not been confirmed.</p>
  `;

  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(CF_ACCOUNT_ID)}/email/sending/send`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${CF_EMAIL_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: PREORDER_TO,
        from: PREORDER_FROM,
        reply_to: submission.email,
        subject,
        text,
        html,
      }),
    });

    const result = await response.json().catch(() => null);
    if (!response.ok || result?.success !== true) {
      const errorCodes = Array.isArray(result?.errors) ? result.errors.map((error) => error.code).filter(Boolean) : [];
      console.error('Preorder Email Sending rejected request:', response.status, errorCodes);
      return json({ ok: false, code: 'EMAIL_SEND_REJECTED', message: 'We could not send the request right now.' }, 502);
    }
  } catch (error) {
    console.error('Preorder email delivery failed:', error instanceof Error ? error.name : 'Unknown error');
    return json({ ok: false, code: 'EMAIL_SEND_FAILED', message: 'We could not send the request right now.' }, 502);
  }

  return json({ ok: true, accepted: true, code: 'EMAIL_ACCEPTED' });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/preorder') return handlePreorder(request, env);
    if (url.pathname.startsWith('/api/')) return json({ ok: false, code: 'NOT_FOUND', message: 'Not found.' }, 404);
    return env.ASSETS.fetch(request);
  },
};
