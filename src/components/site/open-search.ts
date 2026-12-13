export const OPEN_SEARCH_EVENT = "dailyuse:open-search";
export function openSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}
