/**
 * The whole app is one static page and the URL says what to show: /app?g=<group>&tab=<tab>&sheet=<sheet>.
 * Moving around never calls the server, which keeps it instant and lets it work offline.
 */
const APP = '/app';

type Params = Record<string, string | null>;

let sheetsOpened = 0;

function urlWith(params: Params): string {
  const search = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(params)) {
    if (value === null) search.delete(key);
    else search.set(key, value);
  }
  const query = search.toString();
  return query ? `${APP}?${query}` : APP;
}

export function goHome(): void {
  window.history.pushState(null, '', APP);
}

/** For a group just made: takes the place of the form, so going back doesn't reopen it. */
export function showNewGroup(id: string): void {
  sheetsOpened = 0;
  window.history.replaceState(null, '', `${APP}?g=${id}`);
}

export function openGroup(id: string, tab?: string): void {
  window.history.pushState(null, '', `${APP}?g=${id}${tab ? `&tab=${tab}` : ''}`);
  window.scrollTo(0, 0);
}

export function setTab(tab: string): void {
  window.history.replaceState(null, '', urlWith({ tab }));
}

/** Opening a sheet adds a step to the history, so the phone's back button closes it. */
export function openSheet(sheet: string): void {
  const url = urlWith({ sheet });
  if (new URLSearchParams(window.location.search).has('sheet')) {
    window.history.replaceState(null, '', url);
    return;
  }
  sheetsOpened += 1;
  window.history.pushState(null, '', url);
}

/** From home, where the expense's group isn't open yet. */
export function openExpense(groupId: string, expenseId: string): void {
  openGroup(groupId);
  openSheet(`expense.${expenseId}`);
}

/** For work that finishes later, when another sheet may have been opened since. */
export const isSheetOpen = (sheet: string): boolean =>
  new URLSearchParams(window.location.search).get('sheet') === sheet;

export function closeSheet(): void {
  if (!new URLSearchParams(window.location.search).has('sheet')) return;
  if (sheetsOpened > 0) {
    sheetsOpened -= 1;
    window.history.back();
  } else {
    window.history.replaceState(null, '', urlWith({ sheet: null }));
  }
}
