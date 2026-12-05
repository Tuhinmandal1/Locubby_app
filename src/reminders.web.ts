// Browser stand-in: reminders only work on the phone.
import type { Planned } from './logic';
export const askPermission = async () => true;
export const hasPermission = async () => true;
export const schedule = async (_list: Planned[]) => {};
export const sendTest = async () => {};
export const useTappedItem = (): { id: string; stamp: number } | null => null;
