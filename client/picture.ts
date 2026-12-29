import { PICTURE_SIZE as SIZE } from '@/lib/picture';
import { callApi } from './api';
import { sync } from './store';

export class UnreadablePhoto extends Error {}

/** The middle of the photo as a small square JPEG. Drawing it again also drops where it was taken. */
async function cropPicture(photo: File): Promise<string> {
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

let last: Promise<unknown> = Promise.resolve();

/** One at a time, even if the form was closed and opened again, so that the newest choice is what stays. */
function inOrder(task: () => Promise<void>): Promise<void> {
  const run = last.then(task);
  last = run.catch(() => {});
  return run;
}

/**
 * Unlike changes to a group, this needs internet. The sync brings the new picture into every group. The
 * server refuses it if `userId`, the person on the screen, is no longer the one signed in.
 */
export const savePicture = (userId: string, photo: File): Promise<void> =>
  inOrder(async () => {
    const jpeg = await cropPicture(photo).catch((cause: unknown) => {
      throw new UnreadablePhoto('This photo could not be read.', { cause });
    });
    await callApi('/api/picture', { userId, jpeg }, 'PUT');
    await sync();
  });

/** Goes back to the picture from Google. */
export const removePicture = (userId: string): Promise<void> =>
  inOrder(async () => {
    await callApi('/api/picture', { userId }, 'DELETE');
    await sync();
  });
