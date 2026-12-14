import { useLocalSearchParams, useRouter } from 'expo-router';

import { RechargeCelebration } from '@/features/gamification';
import { RechargeEditor } from '@/features/recharges';
import { ScrollScreen } from '@/shared/ui';

export default function NewRechargeScreen() {
  const router = useRouter();
  // Filled from the charge timer, when opened from it.
  const params = useLocalSearchParams<{ start?: string; end?: string; minutes?: string }>();
  const number = (text?: string) => (text && /^\d+$/.test(text) ? Number(text) : undefined);
  const draft = {
    startPercent: number(params.start),
    endPercent: number(params.end),
    durationMinutes: number(params.minutes),
  };
  // Opened directly (e.g. a web link), there is no history to go back to.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/recharges'));
  return (
    <ScrollScreen>
      <RechargeEditor
        onDone={goBack}
        draft={draft}
        renderAfterSave={(recharge, done) => (
          <RechargeCelebration recharge={recharge} onContinue={done} />
        )}
      />
    </ScrollScreen>
  );
}
