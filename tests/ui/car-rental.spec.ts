import { test, expect } from '@playwright/test';
import { CarRentalPage, DateRange } from '../../pages/CarRentalPage';

const LOCATION = 'New York';
const PICKUP_OFFSET_DAYS = 30;
const RETURN_OFFSET_DAYS = 33;

function addDays(base: Date, days: number): Date {
  const result = new Date(base);
  result.setHours(12, 0, 0, 0);
  result.setDate(result.getDate() + days);
  return result;
}

function buildDateRange(pickupOffset: number, returnOffset: number): DateRange {
  const today = new Date();
  return {
    pickup: addDays(today, pickupOffset),
    return: addDays(today, returnOffset),
  };
}

test.describe('Booking.com Car Rental UI', () => {
  let carRentalPage: CarRentalPage;

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    });
    carRentalPage = new CarRentalPage(page);
    await carRentalPage.navigate();
  });

  test('TC-001: Successful search for New York with future date range', async ({ page }) => {
    const range = buildDateRange(PICKUP_OFFSET_DAYS, RETURN_OFFSET_DAYS);

    await carRentalPage.search(LOCATION, range);
    await carRentalPage.dismissModal();

    await expect(page.getByText('cars available', { exact: false })).toBeVisible();
    expect(await carRentalPage.getResultCount()).toBeGreaterThan(0);
  });

  test('TC-002: Filter by Small car type keeps a populated result set', async () => {
    const range = buildDateRange(PICKUP_OFFSET_DAYS, RETURN_OFFSET_DAYS);
    await carRentalPage.search(LOCATION, range);

    await carRentalPage.applySmallCarFilter();

    await expect(carRentalPage.resultsContainer).toBeVisible();
    expect(await carRentalPage.getResultCount()).toBeGreaterThan(0);
  });

  test('TC-003: Sort by price ascending produces non-decreasing prices', async () => {
    const range = buildDateRange(PICKUP_OFFSET_DAYS, RETURN_OFFSET_DAYS);
    await carRentalPage.search(LOCATION, range);

    await carRentalPage.sortByPriceAscending();
    const prices = await carRentalPage.getVisiblePrices();

    expect(prices.length).toBeGreaterThan(1);
    for (let i = 1; i < prices.length; i++) {
      expect(prices[i]).toBeGreaterThanOrEqual(prices[i - 1]);
    }
  });

  test('TC-004: Return date before pickup is either blocked by the picker or surfaces validation', async () => {
    const invalidRange: DateRange = {
      pickup: addDays(new Date(), 5),
      return: addDays(new Date(), 2),
    };

    await carRentalPage.enterLocation(LOCATION);

    // Booking's calendar may refuse a return date earlier than pickup — that IS validation.
    // Only swallow that specific failure; surface any other error instead of silently passing.
    let pickerBlocked = false;
    try {
      await carRentalPage.setDates(invalidRange);
    } catch (err) {
      if (err instanceof Error && /Unable to select date/.test(err.message)) {
        pickerBlocked = true;
      } else {
        throw err;
      }
    }

    if (pickerBlocked) return;

    await carRentalPage.submitSearch();
    const errorShown = await carRentalPage.hasValidationError();
    const stayedOnLanding = !(await carRentalPage.isOnResultsPage());

    expect(
      errorShown || stayedOnLanding,
      'Expected a validation error or to stay on the landing page for an invalid date range'
    ).toBe(true);
  });

  test('TC-005: Empty location submission blocks the search', async () => {
    await carRentalPage.submitSearch();

    const errorShown = await carRentalPage.hasValidationError();
    const stayedOnLanding = !(await carRentalPage.isOnResultsPage());

    expect(
      errorShown || stayedOnLanding,
      'Expected a validation error or to stay on the landing page when location is empty'
    ).toBe(true);
  });
});
