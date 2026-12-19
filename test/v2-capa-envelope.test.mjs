import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateCapaClosureV2 } from '../lib/v2-capa-envelope.js';

test('evaluateCapaClosureV2 flags incomplete CAPA closure evidence', () => {
  const res = evaluateCapaClosureV2({
    hasRootCause: true,
    hasCorrectiveAction: true,
    hasEffectivenessVerification: false,
  });
  assert.equal(res.readyToClose, false);
  assert.deepEqual(res.missingEvidence, ['effectiveness_verification']);
});
