import type { SheetSpec } from '../../sdk/sheet';

/** Uses the app's fixed date for sheets that do not set their own. */
export const withToday = (spec: SheetSpec, today: string | undefined): SheetSpec =>
  today && !spec.today ? { ...spec, today } : spec;
