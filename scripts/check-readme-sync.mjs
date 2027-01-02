#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FILES = [
  'README.md',
  'README-zh-TW.md',
  'README-en.md',
  'README-ja.md',
  'README-ko.md',
  'README-hi.md',
  'README-es.md',
  'README-pt.md',
  'README-fr.md',
  'README-de.md',
  'README-ru.md',
];
const CANONICAL_SWITCHER = '[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)';
const INSTALL_COMMAND = 'dsh plugin --profile web add dsh-qms-capa';
const EXPECTED_CONFIG_KEYS = ['DSH_HOME'];

const sectionCount = (text) => (text.match(/^## /gmu) ?? []).length;

const baselinePath = path.join(root, FILES[0]);
if (!existsSync(baselinePath)) {
  console.error(`[FAIL] ${FILES[0]} is missing`);
  process.exit(1);
}
const baseline = readFileSync(baselinePath, 'utf8');
const expectedSections = sectionCount(baseline);

const failures = [];

for (const file of FILES) {
  const filePath = path.join(root, file);
  if (!existsSync(filePath)) {
    failures.push(`${file} is missing`);
    continue;
  }
  const text = readFileSync(filePath, 'utf8');
  if (text.trim() === '') {
    failures.push(`${file} is empty`);
    continue;
  }
  const count = sectionCount(text);
  if (count !== expectedSections) {
    failures.push(`${file}: ${count} '## ' sections, expected ${expectedSections}`);
  }
  if (!text.includes(CANONICAL_SWITCHER)) {
    failures.push(`${file}: missing canonical 11-language switcher`);
  }
  if (!text.includes(INSTALL_COMMAND)) {
    failures.push(`${file}: missing install command "${INSTALL_COMMAND}"`);
  }
  for (const key of EXPECTED_CONFIG_KEYS) {
    if (!text.includes(`\`${key}\``) && !text.includes(key)) {
      failures.push(`${file}: missing config key "${key}"`);
    }
  }
}

if (failures.length > 0) {
  console.error('readme-sync failed:');
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(`readme-sync: all ${FILES.length} READMEs share ${expectedSections} sections, canonical 11-language switcher, 1 install command, and ${EXPECTED_CONFIG_KEYS.length} config key(s) (${EXPECTED_CONFIG_KEYS.join(', ')}).`);
