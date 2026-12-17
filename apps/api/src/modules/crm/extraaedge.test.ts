import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLead, crmPhone, readReply } from './extraaedge.js';

const config = { token: 'test-token', source: 'vsmedu' };
const contact = { name: 'Test Student', email: 'test@example.com', phone: '+91 98765 43210', city: 'Mumbai' };

test('phone numbers are sent as 10 digits', () => {
  for (const phone of ['9876543210', '+91 98765 43210', '09876543210', '91-9876543210']) assert.equal(crmPhone(phone), '9876543210');
});

test('each form is sent with its own source and fields', () => {
  const enquire = buildLead('enquire', contact, {}, config);
  assert.equal(enquire.LeadSource, 'Website Enquiry');
  assert.deepEqual(enquire.ArrE1Ids, [1]);
  const popup = buildLead('popup', contact, { state: 'Maharashtra' }, config);
  assert.equal(popup.State, 'Maharashtra');
  assert.equal('ArrE1Ids' in popup, false);
  const apply = buildLead('apply', contact, { course: 'Marketing' }, config);
  assert.equal(apply.LeadSource, 'Application Form');
  assert.deepEqual(apply.ArrE2Ids, [6]);
});

test('a campaign in the address replaces the default source', () => {
  const lead = buildLead('enquire', contact, { utm: { source: 'google', campaign: 'pgdm-2027' } }, config);
  assert.equal(lead.LeadSource, 'google');
  assert.equal(lead.LeadCampaign, 'pgdm-2027');
});

test('replies: new and existing leads are delivered; refusals are not retried; outages are', () => {
  assert.deepEqual(readReply(200, '{"leadId":12}'), { ok: true, crmLeadId: '12' });
  assert.equal(readReply(200, '{"leadId":0,"leadAlreadyExists":true}').ok, true);
  for (const [status, body, retry] of [[200, '{"leadId":0,"result":"Failed"}', false], [200, '{}', false], [200, '<html>', false], [401, '', false], [503, '', true], [429, '', true]] as const) {
    const result = readReply(status, body);
    assert.equal(result.ok, false);
    assert.equal(!result.ok && result.retry, retry);
  }
});
