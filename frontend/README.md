# Frontend

Az időpontfoglaló Angular-alkalmazása. A teljes projekt leírása és az indítás a gyökérben lévő `README.md`-ben van.

## Parancsok

| Parancs | Mit csinál |
| --- | --- |
| `npm start` | fejlesztői szerver a http://localhost:4200 címen; az `/api` kéréseket a backendnek továbbítja (`proxy.conf.json`) |
| `npm test` | egységtesztek (Vitest) |
| `npm run build` | éles build a `dist/` mappába |
| `npx prettier --check src` | formázás ellenőrzése |

## Mappák

- `src/app/core/api`: a REST-hívások, backend-modulonként egy osztály, és a közös típusok (`api.models.ts`)
- `src/app/core/auth`: a munkamenet (`AuthService`, `SessionStore`, `SessionTimer`), a guardok és a tokent küldő interceptor
- `src/app/core/http`: a backend `ProblemDetail` válaszaiból felhasználói üzenet
- `src/app/core/time`: dátumok és az üzlet ideje (Europe/Budapest), a böngésző időzónájától függetlenül
- `src/app/core/forms`, `src/app/core/ui`: közös űrlapszabályok, párbeszédablakok, értesítések
- `src/app/layout`: az oldal kerete és a szerepkörtől függő menü
- `src/app/features`: az oldalak, funkciónként egy mappa

## Megállapodások

- Önálló komponensek, signalok, zóna nélküli változásérzékelés.
- Az oldal csak megjelenít; a nagyobb logika külön osztályba kerül (például `BookingFlow`, `ScheduleEntries`), a tiszta függvények pedig külön fájlba, saját teszttel.
- A felület szövegei egyelőre magyarul, a kódban vannak.
