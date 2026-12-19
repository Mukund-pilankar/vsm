import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLead, crmPhone, readReply } from './extraaedge.js';

const contact = { name: 'Test Student', email: 'test@example.com', phone: '+91 98765 43210', city: 'Mumbai' };

test('phone numbers are sent as 10 digits', () => {
  for (const phone of ['9876543210', '+91 98765 43210', '09876543210', '91-9876543210']) assert.equal(crmPhone(phone), '9876543210');
});

test('a lead has only the fields that were filled in', () => {
  assert.deepEqual(buildLead(contact, { state: 'Maharashtra', utm: { source: 'google' } }), {
    FirstName: 'Test Student', MobileNumber: '9876543210', Email: 'test@example.com', State: 'Maharashtra', City: 'Mumbai', LeadSource: 'google',
  });
  const placement = buildLead({ ...contact, organization: 'Org', designation: 'HR', message: 'Hiring' }, {});
  assert.deepEqual([placement.Organization, placement.Designation, placement.Message], ['Org', 'HR', 'Hiring']);
});

test('accepted and existing leads are delivered', () => {
  assert.deepEqual(readReply(200, '{"leadId":12}'), { ok: true, crmLeadId: '12' });
  for (const body of ['', '"ok"', '{}', '{"result":"Success"}', '{"leadId":0,"leadAlreadyExists":true}']) assert.equal(readReply(200, body).ok, true, body);
});

test('refusals are not retried; outages are', () => {
  for (const [status, body, retry] of [[200, '{"result":"Failed"}', false], [200, '{"success":false}', false], [200, '<html>', false], [404, '', false], [503, '', true], [429, '', true]] as const) {
    const result = readReply(status, body);
    assert.equal(result.ok, false);
    assert.equal(!result.ok && result.retry, retry);
  }
});
