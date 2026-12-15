import assert from 'node:assert/strict';
import test from 'node:test';
import { localizeOldSiteContent, localizeOldSiteText, localizeOldSiteUrl } from '@vsmedu/contracts/old-site-links';

test('old-site addresses become paths on this website', () => {
  assert.equal(localizeOldSiteUrl('https://vsmedu.com/top-finance-skills/'), '/blogs/top-finance-skills/');
  assert.equal(localizeOldSiteUrl('https://www.vsmedu.com/admissions/application-form/?a=1#b'), '/admissions/application-form/?a=1#b');
  assert.equal(localizeOldSiteUrl('https://vsmedu.com/blogs/'), '/blogs/');
  assert.equal(localizeOldSiteUrl('https://vsmedu.com'), '/');
  assert.equal(localizeOldSiteUrl('https://vsmedu.com/wp-content/uploads/2024/09/a.pdf'), '/wp-content/uploads/2024/09/a.pdf');
  assert.equal(localizeOldSiteUrl('https://vsmedu.com/in-demand-specialisations/oper'), '/our-academics/in-demand-specialisations/operations-and-supply-chain-management-specialisation/');
});

test('other websites and subdomains are unchanged', () => {
  for (const url of ['https://pgdm.vsmedu.com/', 'https://vsmedu.com.example.org/x/', 'https://example.org/?u=https://vsmedu.com/x/', '/about-us/']) assert.equal(localizeOldSiteUrl(url), url);
});

test('HTML links change, visible text and canonical addresses do not', () => {
  assert.equal(localizeOldSiteText('<a href="https://vsmedu.com/mba-in-mumbai/">https://vsmedu.com/mba-in-mumbai/</a>'), '<a href="/blogs/mba-in-mumbai/">https://vsmedu.com/mba-in-mumbai/</a>');
  const date = new Date(0);
  assert.deepEqual(localizeOldSiteContent({ date, canonicalUrl: 'https://vsmedu.com/x/', items: [{ src: 'https://vsmedu.com/wp-content/a.jpg' }] }), { date, canonicalUrl: 'https://vsmedu.com/x/', items: [{ src: '/wp-content/a.jpg' }] });
});
