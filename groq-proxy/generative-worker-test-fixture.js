// Test-only helper for the existing mocked-research fixtures. Production uses
// Wrangler's disabled default; nothing in deployment imports this module.
export function fetchWithMockGeneration(worker, request, fixtureBindings = {}) {
  return worker.fetch(request, { ...fixtureBindings, FOCUSCHRIST_GENERATIVE_AI: 'enabled' });
}
