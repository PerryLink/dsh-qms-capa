export interface CapaClosureCheckV2 {
  schema: 'DomainResult/v1';
  readyToClose: boolean;
  missingEvidence: string[];
}

export function evaluateCapaClosureV2(input: {
  hasRootCause: boolean;
  hasCorrectiveAction: boolean;
  hasEffectivenessVerification: boolean;
}): CapaClosureCheckV2 {
  const missingEvidence: string[] = [];
  if (!input.hasRootCause) missingEvidence.push('root_cause_analysis');
  if (!input.hasCorrectiveAction) missingEvidence.push('corrective_action_plan');
  if (!input.hasEffectivenessVerification) missingEvidence.push('effectiveness_verification');
  return { schema: 'DomainResult/v1', readyToClose: missingEvidence.length === 0, missingEvidence };
}
