// Public API of the recharges feature. Other features and the app import only from here.
export {
  measureChargingLoss,
  overallLossPercent,
  minPercentGainForLoss,
  plausibleLossRange,
  type ChargingLossReport,
  type LossMeasurement,
} from './domain/chargingLoss';
export {
  validateOdometerReading,
  type OdometerIssue,
  type OdometerReading,
} from './domain/odometer';
export {
  chargeLocations,
  costCentsFromUnitPrice,
  rechargeSchema,
  type ChargeLocation,
  type Recharge,
} from './domain/recharge';
export { ChargeTimer, type ChargeDraft } from './components/ChargeTimer';
export { ExportRechargesButton } from './components/ExportRechargesButton';
export { RechargeEditor } from './components/RechargeEditor';
export { RechargesOverview } from './components/RechargesOverview';
export {
  rechargeKeys,
  useDeleteRecharge,
  useLowestRechargeOdometer,
  useRecharges,
  useSaveRecharge,
} from './hooks/useRecharges';
export {
  createRechargeRepository,
  RechargeRepositoryProvider,
  useRechargeRepository,
  type RechargeRepository,
} from './services/rechargeRepository';
