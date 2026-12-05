/**
 * Letöltés a böngészőben: a kapott tartalmat fájlként menti (például a foglalás .ics-fájlját).
 * Azért kell, mert a végpont tokennel védett, így sima hivatkozással nem tölthető le.
 */
export function saveFile(document: Document, content: Blob, fileName: string): void {
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // A letöltés elindulása után szabadítjuk fel (egyes böngészőkben azonnal még korai lenne).
  setTimeout(() => URL.revokeObjectURL(url));
}
