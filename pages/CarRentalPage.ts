import { Page, Locator } from '@playwright/test';
import { SELECTORS, TIMEOUTS } from './selectors';

export interface DateRange {
  pickup: Date;
  return: Date;
}

export class CarRentalPage {
  readonly page: Page;
  readonly cookieAcceptButton: Locator;
  readonly locationInput: Locator;
  readonly locationSuggestionOption: Locator;
  readonly datePickerButton: Locator;
  readonly searchButton: Locator;
  readonly resultsContainer: Locator;
  readonly resultCards: Locator;
  readonly sortDropdown: Locator;
  readonly smallCarFilter: Locator;
  readonly validationMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.cookieAcceptButton = page.locator(SELECTORS.cookieAccept).first();
    this.locationInput = page.locator(SELECTORS.locationInput).first();
    this.locationSuggestionOption = page.locator(SELECTORS.locationOption).first();
    this.datePickerButton = page.locator(SELECTORS.datePickerButton).first();
    this.searchButton = page.locator(SELECTORS.searchButton).first();
    this.resultsContainer = page.locator(SELECTORS.resultsContainer).first();
    this.resultCards = page.locator(SELECTORS.resultCardCta);
    this.sortDropdown = page.locator(SELECTORS.sortDropdown).first();
    this.smallCarFilter = page.locator(SELECTORS.smallCarFilter).first();
    this.validationMessage = page.locator(SELECTORS.validationMessage).first();
  }

  async navigate(): Promise<void> {
    await this.page.addLocatorHandler(
      this.page.locator(SELECTORS.signInModalClose),
      async (btn) => {
        await btn.click().catch(() => {});
      }
    );

    await this.page.goto('/cars/index.html', { waitUntil: 'domcontentloaded' });
    await this.dismissCookieBanner();
  }

  async dismissCookieBanner(): Promise<void> {
    try {
      await this.cookieAcceptButton.waitFor({ state: 'visible', timeout: TIMEOUTS.medium });
      await this.cookieAcceptButton.click({ timeout: TIMEOUTS.short });
      await this.page.waitForTimeout(500);
    } catch {
      // Banner absent or already dismissed — intentional no-op.
    }
  }

  async enterLocation(location: string): Promise<void> {
    await this.locationInput.waitFor({ state: 'visible' });
    await this.locationInput.click();
    await this.locationInput.fill('');
    await this.locationInput.pressSequentially(location, { delay: 80 });
    await this.page.waitForTimeout(1_500);

    const appeared = await this.locationSuggestionOption
      .waitFor({ state: 'visible', timeout: TIMEOUTS.medium })
      .then(() => true)
      .catch(() => false);

    if (appeared) {
      await this.locationSuggestionOption.click();
    } else {
      await this.locationInput.press('ArrowDown');
      await this.page.waitForTimeout(300);
      await this.locationInput.press('Enter');
    }
    await this.page.waitForTimeout(500);
  }

  async setDates(range: DateRange): Promise<void> {
    await this.openDatePicker();
    await this.pickDate(range.pickup);
    await this.pickDate(range.return);
  }

  private async openDatePicker(): Promise<void> {
    try {
      await this.datePickerButton.click({ timeout: TIMEOUTS.medium });
    } catch {
      const fallback = this.page.locator('button:has-text("date"), [data-testid*="date"]').first();
      await fallback.click();
    }
    await this.page.waitForTimeout(500);
  }

  private async pickDate(date: Date): Promise<void> {
    const iso = this.formatISODate(date);
    const aria = this.formatAriaDate(date);
    const dayLocator = this.page.locator(SELECTORS.calendarDay(iso, aria)).first();

    const maxAttempts = 12;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (await dayLocator.isVisible().catch(() => false)) {
        await dayLocator.click();
        await this.page.waitForTimeout(300);
        return;
      }
      const nextBtn = this.page.locator(SELECTORS.nextMonthButton).first();
      if (await nextBtn.isVisible().catch(() => false)) {
        await nextBtn.click();
        await this.page.waitForTimeout(300);
      } else {
        break;
      }
    }
    throw new Error(`Unable to select date: ${iso}`);
  }

  private formatISODate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private formatAriaDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  async submitSearch(): Promise<void> {
    await this.searchButton.click();
  }

  async search(location: string, range: DateRange): Promise<void> {
    await this.enterLocation(location);
    await this.setDates(range);
    await this.submitSearch();
    await this.waitForResults();
  }

  async waitForResults(): Promise<void> {
    for (let attempt = 0; attempt < 2; attempt++) {
      await this.page.waitForSelector(SELECTORS.resultsHeadingCarsAvailable, {
        timeout: TIMEOUTS.results,
      });
      const noResults = await this.page
        .getByText(SELECTORS.noResultsText)
        .isVisible()
        .catch(() => false);
      if (!noResults) {
        await this.dismissModal();
        return;
      }
      if (attempt === 1) throw new Error('No cars available for selected dates/location');
      await this.searchButton.click();
    }
  }

  async dismissModal(): Promise<void> {
    if (this.page.isClosed()) return;
    const closeBtn = this.page.locator(SELECTORS.modalClose).first();
    if (await closeBtn.isVisible({ timeout: TIMEOUTS.short }).catch(() => false)) {
      await closeBtn.click().catch(() => {});
      await this.page.waitForTimeout(400);
    }
  }

  async applySmallCarFilter(): Promise<void> {
    await this.dismissModal();
    await this.smallCarFilter.waitFor({ state: 'visible', timeout: TIMEOUTS.long });
    const cardsBefore = await this.resultCards.count();
    await this.smallCarFilter.click();
    await this.page.waitForFunction(
      ({ prev, selector }) => {
        const cards = document.querySelectorAll(selector).length;
        return cards > 0 && cards !== prev;
      },
      { prev: cardsBefore, selector: SELECTORS.resultCardCta },
      { timeout: TIMEOUTS.extraLong }
    );
  }

  async sortByPriceAscending(): Promise<void> {
    await this.dismissModal();
    await this.sortDropdown.waitFor({ state: 'visible', timeout: TIMEOUTS.long });
    await this.sortDropdown.click();
    await this.page.waitForTimeout(500);
    const option = this.page.locator(SELECTORS.sortByPriceOption).first();
    await option.waitFor({ state: 'visible', timeout: TIMEOUTS.medium });
    await option.click();
    await this.page.waitForTimeout(2_000);
    await this.dismissModal();
  }

  async getVisiblePrices(): Promise<number[]> {
    return this.page.evaluate(
      ({ cardSelector, ctaSelector }) => {
        const prices: number[] = [];
        const cards = Array.from(document.querySelectorAll<HTMLElement>(cardSelector)).filter(
          (card) => card.querySelector(ctaSelector)
        );

        for (const card of cards) {
          const label = Array.from(card.querySelectorAll<HTMLElement>('*')).find(
            (el) =>
              el.children.length === 0 &&
              /^Price for \d+ days?:$/i.test((el.textContent ?? '').trim())
          );
          const priceBlock = label?.parentElement?.nextElementSibling as HTMLElement | undefined;
          if (!priceBlock) continue;

          const walker = document.createTreeWalker(priceBlock, NodeFilter.SHOW_TEXT);
          let node: Node | null;
          while ((node = walker.nextNode())) {
            if (node.parentElement?.closest('s, strike, del')) continue;
            const text = (node.textContent ?? '').replace(/ /g, ' ').trim();
            const match = text.match(/(\d[\d., ]*)/);
            if (!match) continue;
            const num = parseFloat(match[1].replace(/\s/g, '').replace(',', '.'));
            if (!isNaN(num) && num > 0) {
              prices.push(num);
              break;
            }
          }
        }
        return prices;
      },
      { cardSelector: SELECTORS.resultCard, ctaSelector: SELECTORS.resultCardCta }
    );
  }

  async getResultCount(): Promise<number> {
    return this.resultCards.count();
  }

  async hasValidationError(timeout: number = TIMEOUTS.medium): Promise<boolean> {
    return this.validationMessage
      .waitFor({ state: 'visible', timeout })
      .then(() => true)
      .catch(() => false);
  }

  async isOnResultsPage(): Promise<boolean> {
    if (/searchresults|cars\/search/i.test(this.page.url())) return true;
    return this.page
      .getByText(/cars available/i)
      .isVisible()
      .catch(() => false);
  }
}
