import { useTranslation } from 'react-i18next';

import { AppHeader, AppScreen } from '@/components/ui';
import type { IsoDate } from '@/utils/dates';

import { MonthlyCalendar } from './MonthlyCalendar';

/** Monthly Calendar (design-reference row 2, col 4): grid, day summary, day transactions. */
export function MonthlyCalendarView({ initialDate }: { initialDate: IsoDate | null }) {
  const { t } = useTranslation('reports');

  return (
    <AppScreen header={<AppHeader title={t('calendar.title')} back />}>
      <MonthlyCalendar initialDate={initialDate} />
    </AppScreen>
  );
}
