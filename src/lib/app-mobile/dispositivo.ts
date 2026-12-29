/** Telefono: la web app deve comportarsi come l'app ufficiale. */
export function isSmartphoneUserAgent(ua: string | null | undefined): boolean {
  const value = (ua ?? "").trim();
  if (!value) return false;
  if (/iPad|Tablet|PlayBook|Silk/i.test(value) && !/Mobile/i.test(value)) {
    return false;
  }
  return /iPhone|iPod|Android.+Mobile|Windows Phone|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
    value
  );
}

export const APP_MOBILE_HOME = "/app/dashboard";
