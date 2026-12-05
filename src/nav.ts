import { createContext, useContext } from 'react';
export type Route = { name: 'item'; id: string } | { name: 'edit'; id?: string };
export type Tab = 'home' | 'items' | 'places' | 'reminders' | 'settings';
export type ItemFilter = 'all' | 'soon' | 'expired' | 'nowhere' | 'recent' | 'archived';
export const Nav = createContext<{ open: (r: Route) => void; back: () => void; tab: (t: Tab, filter?: ItemFilter) => void; toast: (text: string, undo?: () => void) => void }>(null!);
export const useNav = () => useContext(Nav);
