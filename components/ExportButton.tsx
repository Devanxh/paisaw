'use client';

import { Download } from 'lucide-react';
import { today } from '@/lib/dates';
import { groupToCsv } from '@/lib/export';
import type { Group } from '@/lib/types';
import { Button } from './ui';

export function ExportButton({ group }: { group: Group }) {
  const download = () => {
    // The mark at the start tells Excel that the text is UTF-8.
    const url = URL.createObjectURL(new Blob(['\uFEFF', groupToCsv(group)], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${group.name.replaceAll(/[^\p{L}\p{N} -]/gu, '').trim() || 'group'} ${today()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Button className="w-full" onClick={download}>
      <Download className="size-4" aria-hidden /> Download as a spreadsheet
    </Button>
  );
}
