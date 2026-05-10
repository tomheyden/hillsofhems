import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";

import { defaultLocale, locales } from "./config";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(locales, requested) ? requested : defaultLocale;

  const messages = (await import(`@/messages/${locale}.json`)).default;

  return {
    locale,
    messages,
    timeZone: "Europe/Berlin",
    now: new Date(),
    formats: {
      number: {
        currency: {
          style: "currency",
          currency: "EUR",
        },
      },
      dateTime: {
        short: { dateStyle: "short" },
        long: { dateStyle: "long", timeStyle: "short" },
      },
    },
  };
});
