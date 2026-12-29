'use client';

import { type ChangeEvent, useRef, useState } from 'react';
import { toast } from 'sonner';
import { explain } from '@/client/api';
import { closeSheet } from '@/client/navigate';
import { cropPicture, removePicture, savePicture } from '@/client/picture';
import { isOwnPicture } from '@/lib/picture';
import type { User } from '@/lib/types';
import { Avatar } from './icons';
import { Button, FormActions } from './ui';

/** Your own picture, in place of the one from Google. */
export function PictureForm({ user }: { user: User }) {
  const input = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (save: () => Promise<void>, done: string) => {
    setSaving(true);
    setError(null);
    try {
      await save();
      closeSheet();
      toast.success(done);
    } catch (problem) {
      setError(explain(problem));
    } finally {
      setSaving(false);
    }
  };

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const photo = event.target.files?.[0];
    event.target.value = '';
    if (!photo) return;
    let jpeg: string;
    try {
      jpeg = await cropPicture(photo);
    } catch (problem) {
      console.error(problem);
      setError('That photo couldn’t be read. Try another one.');
      return;
    }
    await run(() => savePicture(jpeg), 'Picture saved');
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-center">
        <Avatar member={user} className="size-28 text-4xl" />
      </div>
      <p className="text-center text-sm text-quiet">
        Friends in your groups see it. The middle of the photo is used.
      </p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label="Photo of you"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => void choose(event)}
      />
      <FormActions error={error}>
        {isOwnPicture(user.imageUrl) && (
          <Button
            look="danger"
            size="large"
            disabled={saving}
            onClick={() => void run(removePicture, 'Picture removed')}
          >
            Remove
          </Button>
        )}
        <Button
          look="primary"
          size="large"
          data-focus
          disabled={saving}
          onClick={() => input.current?.click()}
          className="flex-1"
        >
          {saving ? 'Saving…' : 'Choose a photo'}
        </Button>
      </FormActions>
    </div>
  );
}
