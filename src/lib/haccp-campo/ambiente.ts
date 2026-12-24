/** Da ora l'area HACCP Campo è in prova: i salvataggi non sono storico ufficiale. */
export const HACCP_CAMPO_MODALITA_TEST = true;

export function haccpCampoUfficiale(): boolean {
  return !HACCP_CAMPO_MODALITA_TEST;
}
