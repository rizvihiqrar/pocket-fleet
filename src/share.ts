// File and text sharing that works in Expo Go on a phone and in the browser build.
import { Platform, Share } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';

function webDownload(name: string, text: string, mime: string) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareTextFile(name: string, text: string, mime = 'text/csv'): Promise<void> {
  if (Platform.OS === 'web') return webDownload(name, text, mime);
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.write(text);
  await Sharing.shareAsync(f.uri, { mimeType: mime, dialogTitle: name, UTI: 'public.comma-separated-values-text' });
}

// Returns 'shared' or 'copied' so the screen can say what happened.
export async function shareText(message: string): Promise<'shared' | 'copied'> {
  if (Platform.OS === 'web') {
    const nav = navigator as Navigator & { share?: (d: { text: string }) => Promise<void> };
    if (nav.share) { try { await nav.share({ text: message }); return 'shared'; } catch { /* fall through to copy */ } }
    await navigator.clipboard?.writeText(message);
    return 'copied';
  }
  await Share.share({ message });
  return 'shared';
}

export async function printOrShareHtml(html: string): Promise<void> {
  if (Platform.OS === 'web') { await Print.printAsync({ html }); return; }
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Pocket Fleet Labels', UTI: 'com.adobe.pdf' });
}
