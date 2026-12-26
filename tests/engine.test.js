import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../engine.js';

const resume = `Professional Experience
Senior Infrastructure Engineer
Managed VMware vSphere and Windows Server environments. Automated recurring tasks using PowerShell.
Education
MSc Information Technology`;

test('analyzer detects resume evidence and produces a score when enough skills are recognised', () => {
  const result = analyze(
    'Required skills: VMware vSphere, Windows Server and PowerShell. Preferred: Azure. At least 8 years experience.',
    resume,
    10
  );
  assert.ok(result.items.length >= 4);
  assert.notEqual(result.score, null);
  assert.ok(result.items.some(i => i.name === 'VMware' && i.status === 'proven'));
});

test('remote policy recognises Remote - India', () => {
  const result = analyze('This is a Remote - India role requiring VMware and Windows Server.', resume, 10);
  assert.equal(result.facts['Work policy'], 'Remote');
});

test('remote policy recognises work from home', () => {
  const result = analyze('Work from home role. Required VMware and Windows Server.', resume, 10);
  assert.equal(result.facts['Work policy'], 'Remote');
});

test('hybrid policy takes precedence over general remote wording', () => {
  const result = analyze('Hybrid role with some remote flexibility. Required VMware and Windows Server.', resume, 10);
  assert.equal(result.facts['Work policy'], 'Hybrid');
});

test('on-site policy is not reported as remote', () => {
  const result = analyze('On-site role based in Chennai. Required VMware and Windows Server.', resume, 10);
  assert.equal(result.facts['Work policy'], 'On-site');
});
