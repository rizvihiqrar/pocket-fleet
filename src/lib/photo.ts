import * as ImageManipulator from 'expo-image-manipulator';

// Shrinks a picked photo to a small JPEG data URI so a big library stays light on the phone.
export async function toSmallDataUri(uri: string): Promise<string> {
  const r = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 480 } }], { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true });
  return `data:image/jpeg;base64,${r.base64}`;
}
