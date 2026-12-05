// Photos are copied into the app's private folder.
import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { uid } from './logic';

export async function addPhoto(from: 'camera' | 'gallery'): Promise<string | null> {
  if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return null;
  const open = from === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await open({ mediaTypes: ['images'], quality: 0.6 });
  if (result.canceled) return null;
  const target = new File(Paths.document, `${uid()}.jpg`);
  await new File(result.assets[0].uri).copy(target);
  return target.uri;
}
export function removePhoto(uri: string) {
  try { const f = new File(uri); if (f.exists) f.delete(); } catch (e) { console.warn('Could not delete photo', e); }
}
