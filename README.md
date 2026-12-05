# Borbély-foglaló

Időpontfoglaló rendszer borbélyüzleteknek, szakdolgozati projekt.

- Backend: Spring Boot (Java 21), REST API, JWT-alapú, állapotmentes hitelesítés
- Frontend: Angular (önálló komponensek, signalok, Angular Material, FullCalendar)
- Adatbázis: PostgreSQL Dockerben, a sémát a Liquibase hozza létre

## Futtatás

Szükséges: JDK 21, Docker Desktop, Node.js.

1. Másold le a `.env.example` fájlt `.env` néven, és töltsd ki:
   - `POSTGRES_PASSWORD`: az adatbázis jelszava
   - `JWT_SECRET`: legalább 32 bájtos, Base64 kódolású kulcs, például PowerShellben:
     `$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)`
   - `OWNER_EMAIL`, `OWNER_PASSWORD`: a tulajdonosi fiók adatai (a jelszó 8–64 karakter, betűvel és számmal)
2. Indítsd el az adatbázist:
   ```
   docker compose up -d
   ```
3. Indítsd el a backendet:
   ```
   cd backend
   .\mvnw.cmd spring-boot:run
   ```
   Címe: http://localhost:8080
   Az első indításkor létrejön a tulajdonosi fiók a `.env` adataival.
4. Indítsd el a frontendet:
   ```
   cd frontend
   npm install
   npm start
   ```
   Címe: http://localhost:4200 (az `/api` kéréseket a fejlesztői szerver továbbítja a backendnek, lásd `frontend/proxy.conf.json`).

## Bemutató adatok

A backend `demo` profillal indítva üres adatbázisba bemutató adatokat tölt: szolgáltatásokat, borbélyokat, vendégeket, három hét munkaidőt és néhány foglalást.

```
cd backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=demo"
```

Minden bemutató fiók jelszava `Demo1234`, például `vilma@example.com` (vendég) és `kovacs.peter@example.com` (borbély). Ha az adatbázisban már van szolgáltatás vagy borbély, nem tölt be semmit; tiszta induláshoz `docker compose down -v`, majd `docker compose up -d`.

A `backend/http` mappában vannak példakérések az API kipróbálásához.

## Tesztek

```
cd backend
.\mvnw.cmd test
```

Az integrációs tesztek a Testcontainers segítségével saját PostgreSQL-t indítanak, ehhez futnia kell a Dockernek.

```
cd frontend
npm test
```

A szabad időpontokat kereső két algoritmus (egyszerű és csúszóablakos) futásideje JMH-val mérhető:

```
cd backend
.\mvnw.cmd -Pbenchmark test-compile exec:exec
```

## Felépítés

A böngészőben futó Angular-alkalmazás JSON-t cserél a backenddel. Belépéskor a backend egy órára szóló JWT-t ad, a frontend ezt minden kéréshez a `Authorization: Bearer …` fejlécben küldi. A szerver nem tárol munkamenetet.

```mermaid
flowchart LR
  B["Böngésző<br/>Angular SPA"] -- "REST / JSON<br/>Bearer JWT" --> S["Spring Boot<br/>backend"]
  S -- "JPA / Hibernate" --> D[("PostgreSQL")]
  S -. "séma: Liquibase" .-> D
```

### Backend

A kód modulokra (csomagokra) oszlik, és minden modulon belül ugyanaz a három réteg ismétlődik:

```mermaid
flowchart TB
  C["Controller<br/>HTTP-végpontok, DTO-k ellenőrzése"] --> S["Service<br/>üzleti szabályok, tranzakciók"]
  S --> R["Repository<br/>Spring Data JPA"]
  S --> P["Szabályok és számítások<br/>adatbázis nélkül, egységtesztelve"]
  R --> E["Entitás<br/>JPA"]
```

| Csomag | Feladat |
| --- | --- |
| `auth` | regisztráció, belépés, jelszócsere, a bejelentkezett felhasználó adatai |
| `user` | felhasználók (vendég, borbély, tulajdonos) |
| `customer` | vendégkereső a személyzetnek (telefonos foglaláshoz) |
| `serviceoffering` | szolgáltatások (név, időtartam, ár) |
| `barber` | borbélyok, profiljuk és az általuk vállalt szolgáltatások |
| `schedule` | munkaidő-sávok, távollétek, hét másolása; az üzlet ideje (`ScheduleTime`) |
| `slot` | szabad kezdőpontok keresése 15 perces rácson (`DaySlotCalculator`, `SlotFinder`) |
| `booking` | foglalás, lemondás, lezárás (`BookingRules`) |
| `security` | JWT kiadása és ellenőrzése, a bejelentkezett felhasználó (`CurrentUser`), tulajdonosi fiók |
| `common` | közös hibakezelés, jelszószabály, magyar névsor (`HungarianOrder`), óra (`Clock`) |
| `demo` | bemutató adatok a `demo` profilhoz |
| `invoice`, `chat` | a későbbi számlázás és üzenetváltás entitásai (még nincs hozzájuk API) |

Szabályok, amelyeket a kód követ:

- **Modulhatárok.** Egy modul csak a saját repositoryját használja; egy másik modul adatait annak szolgáltatásán vagy lekérdező komponensén (`BookingQuery`, `ScheduleQuery`) keresztül éri el. Kivétel a felhasználói modul (`user`, `auth`, `customer`, `security`), amely közvetlenül használhatja az `AppUserRepository`-t, és a bemutató adatok betöltője.
- **Hibák.** A service-ek üzenetkulccsal dobnak kivételt (`NotFoundException`, `BadRequestException`, `ConflictException`, `ForbiddenException`). A `GlobalExceptionHandler` ebből RFC 9457 szerinti `ProblemDetail` választ készít, a szöveget a `messages.properties` adja. A kérés `Accept-Language` fejléce szerint fordítható: angol nyelvhez egy `messages_en.properties` kell.
- **Idő.** Az aktuális időt a `Clock` bean adja, az entitások paraméterként kapják (például `booking.cancel(now)`), így a tesztek rögzített órával futnak. A munkaidő az üzlet helyi idejében (Europe/Budapest), a foglalás és a távollét UTC-ben tárolódik.
- **Jogosultság.** A szerepkör szerinti hozzáférést a `SecurityConfig` szabja meg. A controller `CurrentUser` paramétert kap (azonosító és szerepkör), a részletes jogosultságot (például hogy a borbély csak a saját naptárát kezelheti) a service ellenőrzi.
- **Entitások.** Setterek helyett a változást kimondó metódusok vannak: `cancel(now)`, `changePassword(hash)`, `updateProfile(bio, előidő)`, `deactivate()`.

A fő függőségek a modulok között:

```mermaid
flowchart LR
  auth --> user
  auth --> barber
  customer --> user
  barber --> user
  barber --> serviceoffering
  booking --> barber
  booking --> slot
  booking --> user
  slot --> barber
  slot --> schedule
  slot -- "BookingQuery" --> booking
  schedule --> barber
  schedule -- "BookingQuery" --> booking
```

### Frontend

```
frontend/src/app/
  core/       közös rész: api (REST-hívások), auth (munkamenet, guardok, interceptor),
              http (hibaüzenetek), i18n (nyelvek, formátumok), pwa (telepíthető alkalmazás),
              time (üzleti idő), forms, ui (párbeszédablakok, értesítések)
  layout/     az oldal kerete és a menü
  features/   az oldalak, funkciónként egy mappa
```

Az oldalak önálló komponensek, az útvonalak lustán töltődnek be. Az állapot signalokban van (zóna nélküli változásérzékelés). A nagyobb oldalak logikája külön osztályban van, például a foglalásé a `BookingFlow`-ban, a beosztás mentése a `ScheduleEntries`-ben.

**Nyelvek.** A felület magyarul és angolul is elérhető, a fejlécben lehet váltani. A szövegek a `public/i18n/hu.json` és `en.json` fájlokban vannak (Transloco), a dátumokat és az árakat a `core/i18n/format.ts` formázza a nyelv szerint. A backend az `Accept-Language` fejléc szerint adja a hibaüzeneteket; a szolgáltatások neve és leírása mindkét nyelven tárolva van.

**Telepíthető alkalmazás (PWA).** Éles buildben service worker tárolja a felületet, így gyorsan indul, és telepíthető a telefon kezdőképernyőjére vagy asztali alkalmazásként. Az API-hívásokat nem tárolja, a foglalási adatok mindig frissek. Kipróbálás (a backend fusson):

```powershell
cd frontend
npm run build
npx http-server dist/frontend/browser -p 4300 -P http://localhost:8080
```

Utána a `http://localhost:4300` címen a böngésző címsorában megjelenik a telepítés ikonja. Az `ng serve` alatt nincs service worker.

| Útvonal | Ki látja | Mit tud |
| --- | --- | --- |
| `/` | mindenki | kínálat: szolgáltatások és borbélyok |
| `/foglalas` | mindenki (foglalni belépve) | foglalás lépésenként; a személyzet vendég nevében is |
| `/foglalasaim` | vendég | saját foglalások, lemondás |
| `/naptar` | borbély, tulajdonos | heti naptár, foglalás lezárása vagy lemondása |
| `/beosztas` | borbély, tulajdonos | munkaidő és távollét felvétele, hét másolása |
| `/profil` | borbély | bemutatkozás és foglalási határidő |
| `/szolgaltatasok`, `/borbelyok` | tulajdonos | szolgáltatások és borbélyok kezelése |
| `/belepes`, `/regisztracio`, `/jelszo` | – | belépés, regisztráció, jelszócsere |
