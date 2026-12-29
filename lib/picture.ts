/** Where a picture that someone chose is read from. Any other address is the one from Google. */
const PATH = '/api/picture/';

export const pictureUrl = (id: string) => `${PATH}${id}`;

export const isOwnPicture = (imageUrl: string | null) => imageUrl?.startsWith(PATH) ?? false;
