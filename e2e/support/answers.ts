import type { Page, Route } from '@playwright/test';

/** Texts of Section 5.9 and US-011, US-013 as literals of the spec (never imported from the page). */
export const TEXTS = {
  noResponse: 'Cannot reach the server. Check that GloberBooks is running, then try again.',
  generic: 'Something went wrong on our side. Try again.',
  requestFailed: 'The request could not be processed. Reload the page and try again.',
  host: 'This page cannot talk to the server from this address. Open GloberBooks from http://localhost or http://127.0.0.1.',
  full: 'Your library is full (5,000 books). Delete a book to add another.',
  status: 'Choose Unread, Reading or Completed.',
  rating: 'Choose a rating from 1 to 5.',
  ratingNotAllowed: 'Only completed books can be rated.',
} as const;

/** A marker placed in every stubbed `error` text: it must never reach the page (US-013.5). */
export const RAW_ERROR = 'RAW-SERVER-TEXT-4f2a at com.example.Hidden(Hidden.java:42) /api/v1/books';

const BOOKS = /\/api\/v1\/books(\/[^/?#]+(\/(status|rating))?)?(\?[^#]*)?$/;

/** What the page receives instead of the real answer. */
export type Answer = { status: number; body: string } | { abort: true };

/** An error answer in the envelope of the constitution, with the raw text marker as `error`. */
export function fail(status: number, code: string, details?: unknown): Answer {
  const body: Record<string, unknown> = { error: RAW_ERROR, code, timestamp: '2026-03-14T12:00:00.000Z' };
  if (details !== undefined) body.details = details;
  return { status, body: JSON.stringify(body) };
}

/** A wire book for a stubbed `details.existing_book`. */
export function wireBook(title: string, author: string) {
  return { id: '00000000-0000-4000-8000-000000000001', title, author, status: 'reading', rating: null,
    date_added: '2026-03-14T12:00:00.000Z', date_completed: null };
}

/** The route of a stubbed request: arrivals are counted, release answers a held one. */
export interface Stub {
  /** Requests that matched and were taken by the stub (the first `times` ones). */
  arrived(): number;
  /** Answers the held request now (only for `hold: 'hold'`). */
  release(): Promise<void>;
}

/**
 * Answers with a synthetic body but keeps the real response headers (taken from a real GET of the
 * list), so no book changes on the server and the guard fixture still checks the headers.
 */
async function answerRoute(route: Route, answer: Answer): Promise<void> {
  if ('abort' in answer) {
    await route.abort('failed');
    return;
  }
  const list = new URL('/api/v1/books', route.request().url()).toString();
  const real = await route.fetch({ method: 'GET', url: list, postData: undefined });
  await route.fulfill({ response: real, status: answer.status, body: answer.body, contentType: 'application/json' });
}

/**
 * Takes the first `times` requests of one method whose path matches and answers them as given.
 * @param page the page
 * @param method HTTP method
 * @param pathEnd matches the request path (under /api/v1/books)
 * @param answer the synthetic answer or an aborted connection
 * @param mode `now` answers at once, `hold` waits for `release()`, `hang` never answers
 * @param times how many matching requests the stub takes (default 1)
 */
export async function stubAnswer(
  page: Page, method: string, pathEnd: RegExp, answer: Answer,
  mode: 'now' | 'hold' | 'hang' = 'now', times = 1,
): Promise<Stub> {
  let taken = 0;
  const held: Route[] = [];
  await page.route(BOOKS, async (route) => {
    const request = route.request();
    if (request.method() !== method || !pathEnd.test(new URL(request.url()).pathname) || taken >= times) {
      return route.fallback();
    }
    taken += 1;
    if (mode === 'hang') return undefined;
    if (mode === 'hold') {
      held.push(route);
      return undefined;
    }
    return answerRoute(route, answer);
  });
  return {
    arrived: () => taken,
    async release() {
      const route = held.shift();
      if (route === undefined) throw new Error('no held request');
      await answerRoute(route, answer);
    },
  };
}
