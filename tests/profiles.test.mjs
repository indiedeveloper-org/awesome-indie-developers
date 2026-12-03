import test from 'node:test';
import assert from 'node:assert/strict';
import { validate } from '../scripts/profiles.mjs';

const project = () => ({ name: 'My project', description: 'A useful tool.', url: 'https://example.com' });
const profile = () => ({ slug: 'maker', github: 'maker', name: 'Maker', bio: 'Building tools.', location: 'Remote', tags: [], tools: [], projects: [project()] });
const check = value => validate(value, 'maker.json');
const setImage = (value, field, url) => {
  if (field === 'avatar') value.avatar = url;
  else value.projects[0][field] = url;
};

test('existing profiles without images remain valid', () => {
  assert.doesNotThrow(() => check(profile()));
});

for (const field of ['avatar', 'image', 'logo']) {
  test(`${field} accepts HTTPS images up to 2048 characters`, () => {
    for (const url of ['https://example.com/image.svg', 'https://example.com/' + 'a'.repeat(2028)]) {
      const value = profile();
      setImage(value, field, url);
      assert.doesNotThrow(() => check(value));
    }
  });

  test(`${field} rejects malformed, unsafe, and oversized URLs`, () => {
    for (const url of [null, '', 42, {}, [], 'http://example.com/image.png', 'javascript:alert(1)', 'data:image/png;base64,abc', 'https://user:password@example.com/image.png', 'https://example.com/' + 'a'.repeat(2029)]) {
      const value = profile();
      setImage(value, field, url);
      assert.throws(() => check(value), new RegExp(field));
    }
  });
}

test('accepts avatar, cover, and logo together', () => {
  const value = profile();
  for (const field of ['avatar', 'image', 'logo']) setImage(value, field, 'https://example.com/image.png');
  assert.doesNotThrow(() => check(value));
});

test('accepts more than six projects and still validates later entries', () => {
  const value = profile();
  value.projects = Array.from({ length: 21 }, project);
  assert.doesNotThrow(() => check(value));
  value.projects[20].logo = 'http://example.com/logo.png';
  assert.throws(() => check(value), /projects\[20\]\.logo/);
});

test('rejects unknown fields and malformed projects', () => {
  assert.throws(() => check({ ...profile(), unexpected: true }), /Unknown field/);
  const value = profile();
  value.projects[0].unexpected = true;
  assert.throws(() => check(value), /Unknown field/);
  for (const projects of [null, {}, [null], [[]]]) {
    assert.throws(() => check({ ...profile(), projects }));
  }
});
