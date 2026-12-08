import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { COOKIE_IDIOMA, resolverIdioma } from "./config";

export default getRequestConfig(async () => {
  const [almacenCookies, encabezados] = await Promise.all([cookies(), headers()]);

  const locale = resolverIdioma({
    cookie: almacenCookies.get(COOKIE_IDIOMA)?.value,
    acceptLanguage: encabezados.get("accept-language"),
  });

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    timeZone: "America/Costa_Rica",
  };
});
