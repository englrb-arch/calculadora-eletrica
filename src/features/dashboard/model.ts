// Pure public API of the dashboard feature: data shapes and rules, no React. Safe to import from
// another feature's domain code.
export {
  co2AvoidedKg,
  combustionReferenceSchema,
  compareWithCombustion,
  type CombustionReference,
} from './domain/combustion';
export { computeSummary, computeUsageBreakdown, type RechargeEntry } from './domain/metrics';
