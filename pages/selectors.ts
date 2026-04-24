export const TIMEOUTS = {
  short: 3_000,
  medium: 5_000,
  long: 10_000,
  extraLong: 15_000,
  results: 25_000,
} as const;

export const SELECTORS = {
  cookieAccept: [
    '#onetrust-accept-btn-handler',
    'button:has-text("Accept")',
    '[data-testid="cookie-banner-accept"]',
  ].join(', '),

  locationInput: [
    'input[placeholder*="Airport, city" i]',
    'input[placeholder*="city, or station" i]',
    '[data-testid="searchbox-location-input"]',
    'input[aria-label*="Pick-up location" i]',
    'input[aria-label*="pickup" i]',
  ].join(', '),

  locationOption: '[role="listbox"] [role="option"], [role="option"]',

  datePickerButton: [
    '[data-testid="searchbox-datepicker-button"]',
    'button[data-testid*="date-field-start"]',
    '[data-ui-name="datepicker-field-start-date"]',
  ].join(', '),

  // Specific marker that the datepicker calendar has actually rendered days.
  // Avoid [role="dialog"] / [role="grid"] — those match cookie/signin modals too.
  calendarReady: '[data-date]',

  nextMonthButton: [
    '[aria-label="Next month"]',
    'button[aria-label*="next" i]',
    '[data-testid="calendar-next-month"]',
  ].join(', '),

  searchButton: [
    'button[type="submit"]:has-text("Search")',
    '[data-testid="searchbox-submit-button"]',
    'button:has-text("Search")',
  ].join(', '),

  resultsContainer: [
    '[data-testid="searchresults-container"]',
    'main',
    '[data-ui-name="search_results"]',
  ].join(', '),

  resultCardCta: 'button[aria-label="View deal"]',
  resultCard: '[role="group"]',

  sortDropdown: 'button:has-text("Sort by")',
  sortByPriceOption: [
    '[role="option"]:has-text("Price")',
    'li:has-text("Price (low")',
    'button:has-text("Price (low")',
  ].join(', '),

  smallCarFilter: 'button[aria-label="Show small cars"], button:has-text("Small car")',

  validationMessage: [
    '[data-testid="error-message"]',
    '[role="alert"]',
    '.error-message',
    '[class*="error"]',
    '[class*="Error"]',
  ].join(', '),

  modalClose: [
    'button[aria-label="Close"]',
    'button[aria-label="Dismiss sign in information."]',
    '[role="dialog"] button[aria-label*="close" i]',
    '[role="dialog"] button[aria-label*="dismiss" i]',
    '[data-testid="signin-modal-close"]',
  ].join(', '),

  signInModalClose: '[data-testid="signin-modal-close"]',

  resultsHeadingCarsAvailable: ':text("cars available")',
  noResultsText: 'No cars available',

  calendarDay: (iso: string, aria: string): string =>
    `[data-date="${iso}"], td[data-date="${iso}"] span, [aria-label*="${aria}"]`,
} as const;
