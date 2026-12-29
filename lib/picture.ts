/** Where a picture that someone chose is read from. Any other address is the one from Google. */
const PATH = '/api/picture/';

/** In pixels, both ways. Sharp at the largest size the app shows, and only about 20 KB. */
export const PICTURE_SIZE = 256;

export const pictureUrl = (id: string) => `${PATH}${id}`;

export const isOwnPicture = (imageUrl: string | null) => imageUrl?.startsWith(PATH) ?? false;
