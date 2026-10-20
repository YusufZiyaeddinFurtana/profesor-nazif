import { resolveRoute } from "../../app/routes.ts";
export const secretVideoId = "9K2Y-rfUy_4";
export function canDiscoverSecretLesson(
  locale: string,
  pathname: string,
): boolean {
  const route = resolveRoute(pathname);
  return (
    locale === "hil" &&
    route.kind === "education" &&
    route.program === "FTC" &&
    route.categorySlug === "business-management" &&
    !route.lessonId
  );
}
export type NazifConsole = { gizliDers: () => boolean };
type ConsoleTarget = { Nazif?: NazifConsole };
/** Scoped discovery command. It never grants an account role or touches learning progress. */
export function registerSecretLesson(
  target: ConsoleTarget,
  reveal: () => void,
) {
  const previous = Object.getOwnPropertyDescriptor(target, "Nazif");
  let active = true;
  const command: NazifConsole = Object.freeze({
    gizliDers() {
      if (!active) return false;
      reveal();
      return true;
    },
  });
  if (previous && !previous.configurable)
    return () => {
      active = false;
    };
  Object.defineProperty(target, "Nazif", {
    value: command,
    configurable: true,
    enumerable: false,
  });
  return () => {
    active = false;
    if (target.Nazif !== command) return;
    if (previous) Object.defineProperty(target, "Nazif", previous);
    else delete target.Nazif;
  };
}
declare global {
  interface Window {
    Nazif?: NazifConsole;
  }
}
