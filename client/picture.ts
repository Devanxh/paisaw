import { callApi } from './api';
import { sync } from './store';

/** In pixels. Sharp at the largest size the app shows, and only about 20 KB. */
const SIZE = 256;

/** The middle of the photo as a small square JPEG. Drawing it again also drops where it was taken. */
export async function cropPicture(photo: File): Promise<string> {
  const image = await createImageBitmap(photo, { imageOrientation: 'from-image' });
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser can’t read photos.');
  // JPEG has no transparency, and would show it as black.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, SIZE, SIZE);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  image.close();
  return canvas.toDataURL('image/jpeg', 0.85).replace(/^.*,/, '');
}

/** Unlike changes to a group, this needs internet. The sync brings the new picture into every group. */
export async function savePicture(jpeg: string): Promise<void> {
  await callApi('/api/picture', { jpeg }, 'PUT');
  await sync();
}

/** Goes back to the picture from Google. */
export async function removePicture(): Promise<void> {
  await callApi('/api/picture', {}, 'DELETE');
  await sync();
}
