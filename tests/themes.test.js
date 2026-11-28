import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_THEME, THEMES, getTheme } from '../src/theme/themes.js';

test('sekiz benzersiz ve eksiksiz tema sunar', () => {
  assert.equal(THEMES.length, 8);
  assert.equal(new Set(THEMES.map((theme) => theme.id)).size, THEMES.length);
  for (const theme of THEMES) {
    assert.ok(theme.name);
    assert.equal(typeof theme.isDark, 'boolean');
    for (const key of ['background', 'surface', 'textPrimary', 'primary', 'divider']) {
      assert.ok(theme.colors[key], `${theme.id}: ${key}`);
    }
    assert.equal(theme.gradients.main.length, 2);
    assert.ok(theme.gradients.main.every(Boolean));
    assert.equal(theme.colors.tabActive, theme.colors.primary);
    assert.equal(theme.gradients.dark.length, 2);
  }
  assert.equal(THEMES.filter((theme) => !theme.isDark).length, 2);
});

test('bilinmeyen tema kimliğinde varsayılan temaya döner', () => {
  assert.equal(getTheme('ocean').name, 'Derin Okyanus');
  assert.equal(getTheme('missing-theme'), DEFAULT_THEME);
});
