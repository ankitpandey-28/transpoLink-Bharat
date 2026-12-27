// Where unfinished forms are kept in the browser
export const DRAFT_PREFIX = 'transpolink_draft_';

export const removeDrafts = () =>
  Object.keys(localStorage).filter((key) => key.startsWith(DRAFT_PREFIX)).forEach((key) => localStorage.removeItem(key));
