import { useColorScheme } from 'react-native';
const light = { bg: '#e8ecda', surface: '#f8f9ef', ink: '#38101b', muted: '#6c4a4f', line: '#38101b26', tomato: '#b8321f', marigold: '#f2ab1d', olive: '#566a1e', tangerine: '#b85708', onLevel: '#fff8ea' };
const dark: typeof light = { bg: '#220a11', surface: '#341420', ink: '#eef0df', muted: '#c9b3b2', line: '#eef0df2e', tomato: '#ff6a50', marigold: '#f2ab1d', olive: '#b5cc63', tangerine: '#ff8d3a', onLevel: '#220a11' };
export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);
export const font = { head: 'Anybody_800ExtraBold', body: 'AtkinsonHyperlegible_400Regular', bold: 'AtkinsonHyperlegible_700Bold' };
