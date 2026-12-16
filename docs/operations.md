# Procedury operacyjne — Student Portal

Dokument opisuje standardową kolejność wdrożenia, procedury kopii zapasowych i próbnego odtwarzania (restore drill), monitoring oraz plan wycofania wdrożenia (rollback) dla aplikacji **Student Portal** (Next.js App Router + Convex + Better Auth).

---

## 1. Zmienne środowiskowe i wstępne wymagania

| Zmienna | Gdzie ustawić | Wymagania |
|---|---|---|
| `SITE_URL` | Convex (`npx convex env set SITE_URL ...`) | Dokładny publiczny origin aplikacji (np. `https://portal.uczelnia.pl`). Niezgodność powoduje błąd `403 INVALID_ORIGIN`. |
| `BETTER_AUTH_SECRET` | Convex (`npx convex env set BETTER_AUTH_SECRET ...`) | Losowy sekret o długości minimum 32 znaków (np. `openssl rand -base64 48`). Aplikacja odrzuca brakujący, krótki lub przykładowy sekret. |
| `NEXT_PUBLIC_CONVEX_URL` | Hosting Next.js (Vercel / Node) | Adres `https://<deployment>.convex.cloud` zgodny z docelowym deploymentem. |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | Hosting Next.js (Vercel / Node) | Adres `https://<deployment>.convex.site` używany przez Better Auth oraz upload/download plików. |
| `NEXT_PUBLIC_DEMO_MODE` | Hosting Next.js (Vercel / Node) | Opcjonalna. Wartość `false` podczas budowania wyłącza domyślnie dostępne demo. |
| `CONVEX_DEPLOY_KEY` | CI/CD lub hosting (sekret) | Klucz deploymentu Preview lub Production z Convex Dashboard. Nigdy nie commitować do repozytorium. |

---

## 2. Kolejność wdrożenia (Backend → Frontend)

Zawsze wdrażaj **najpierw backend Convex**, a dopiero potem **frontend Next.js**, aby nowe wywołania klienta nie trafiały w brakujące funkcje lub indeksy.

### Krok A — Przygotowanie i weryfikacja artefaktu wydania

```sh
bun install --frozen-lockfile
bun run lint
bun run typecheck
bun run typecheck:convex
bun run test:once
bun run build
bun run test:routes
```

### Krok B — Kopia zapasowa przed wdrożeniem (snapshot)

Przed każdą zmianą produkcyjną wykonaj eksport snapshotu wraz z plikami Convex Storage (patrz sekcja 3).

### Krok C — Wdrożenie backendu Convex

1. Zweryfikuj docelowy deployment (nigdy nie uruchamiaj na produkcji bez jawnego potwierdzenia docelowego środowiska).
2. Upewnij się, że na produkcji ustawione są poprawne zmienne `SITE_URL` i `BETTER_AUTH_SECRET`:
   ```sh
   npx convex env list --prod
   ```
3. Wdróż funkcje i schemat Convex (CI używa `CONVEX_DEPLOY_KEY`):
   ```sh
   npx convex deploy
   ```
4. Zweryfikuj kompletność profili istniejących kont (wszystkie konta muszą mieć wiersz `userProfiles`):
   ```sh
   npx convex run users:findUsersWithoutProfile '{}' --prod
   ```
   Jeśli lista `missing` nie jest pusta, utwórz brakujące profile przed udostępnieniem portalu użytkownikom.
5. Jeśli w poprzedniej wersji istniały bezpośrednie URL-e Convex Storage (`getUrl()`) lub automatyczne zapisy na kursy, zweryfikuj wpisy w `courseParticipants` oraz zrotuj wrażliwe obiekty Storage.

### Krok D — Wdrożenie frontendu Next.js

1. Zbuduj i opublikuj aplikację Next.js ze zmiennymi `NEXT_PUBLIC_CONVEX_URL` i `NEXT_PUBLIC_CONVEX_SITE_URL` wskazującymi na produkcyjny Convex.
2. Przeprowadź smoke-test powdrożeniowy:
   - `GET /` bez ciasteczek → `307` do `/login` z nagłówkami `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`.
   - Przy włączonym demo wybierz „Przeglądaj wersję demo”, otwórz kalendarz, odśwież stronę i zakończ demo w profilu. Sprawdź powrót do logowania.
   - `POST /api/auth/sign-up/email` → `400 EMAIL_PASSWORD_SIGN_UP_DISABLED`.
   - Logowanie testowym kontem każdej z ról (`student`, `teacher`, `admin`), odświeżenie strony, pobranie pliku przez `/api/files`, wylogowanie.
   - Przekroczenie limitu prób logowania (6. próba w ciągu 60 s z tego samego IP) → `429 Too Many Requests` z `X-Retry-After`.

---

## 3. Kopie zapasowe (Backup) i polityka RPO

Portal korzysta z dwóch warstw ochrony danych:
1. **Automatyczne backupy platformy Convex** (włączone w Convex Dashboard dla planu produkcyjnego).
2. **Przenośne snapshoty własne** zawierające wszystkie tabele bazy oraz obiekty Convex File Storage:

```sh
DATE=$(date +%Y-%m-%d)
npx convex export --prod --include-file-storage --path "backup-${DATE}.zip"
```

### Zalecany harmonogram i retencja
- **Częstotliwość (RPO ≤ 24 h):** codzienny automatyczny eksport o 02:00 UTC przez harmonogram CI / zadanie cron na bezpiecznym runnerze z kluczem tylko do eksportu / deploymentu.
- **Dodatkowy eksport ad-hoc:** przed każdym wdrożeniem zmieniającym schemat lub uruchamiającym migrację.
- **Przechowywanie:** szyfrowany zasobnik obiektowy (np. S3 / R2 / GCS z szyfrowaniem SSE i wersjonowaniem), retencja: 30 kopii dziennych + 12 kopii miesięcznych.
- **Higiena bezpieczeństwa:** pliki `backup-*.zip` zawierają dane osobowe i sesje — **nigdy nie commituj** ich do gita i usuwaj lokalne kopie niezwłocznie po weryfikacji (`rm -f backup-*.zip`).

---

## 4. Próbne odtwarzanie (Restore Drill)

Kopia zapasowa, której nie odtworzono, nie jest potwierdzoną kopią. Przeprowadzaj próbny drill **przed wydaniem produkcyjnym oraz raz w miesiącu** na całkowicie odizolowanym środowisku (nigdy na produkcji):

1. Pobierz aktualny snapshot:
   ```sh
   npx convex export --include-file-storage --path /tmp/portal-drill.zip
   ```
2. Utwórz jednorazowe środowisko preview (lub czysty lokalny deployment anonimowy / personal dev):
   ```sh
   npx convex deploy --preview-create "restore-drill-$(date +%Y%m%d)"
   ```
3. Zaimportuj snapshot do środowiska testowego (`--replace` zastępuje całą zawartość docelowego deploymentu testowego):
   ```sh
   npx convex import /tmp/portal-drill.zip --deployment "restore-drill-$(date +%Y%m%d)" --replace
   ```
4. Zweryfikuj odtworzone dane:
   - porównaj liczbę rekordów w tabelach krytycznych (`userProfiles`, `courses`, `courseParticipants`, `courseResources`, `grades`, `messages`, `forumPosts`, `calendarEvents`, `userTasks`, `notifications`, `personalFiles`),
   - sprawdź próbkę dokumentów oraz odczyt pliku ze Storage przez `/api/files`.
   - Jeśli którakolwiek kluczowa tabela ma 0 wierszy mimo niepustego źródła, drill uznaje się za **nieudany** i należy zdiagnozować przyczynę przed wydaniem.
5. Usuń lokalny plik snapshotu (`/tmp/portal-drill.zip`).

---

## 5. Awaryjne odtwarzanie produkcji (Restore Runbook)

> **Uwaga (utrata danych po snapshotcie / RPO):** użycie `--replace` nadpisuje stan produkcji stanem z chwili wykonania snapshotu. Wszystkie zapisy dokonane po utworzeniu kopii zostaną utracone.

1. Zabezpiecz bieżący stan awaryjny (eksport diagnostyczny przed nadpisaniem, jeśli środowisko odpowiada).
2. Włącz tryb serwisowy lub zatrzymaj ruch zapisujący na frontendzie.
3. Uzyskaj świeże, jawne potwierdzenie operatora na operację docelową na `--prod`.
4. Odtwórz zweryfikowany snapshot:
   ```sh
   npx convex import /sciezka/do/backup-YYYY-MM-DD.zip --replace --prod
   ```
5. Potwierdź w Convex Dashboard i poprzez `users:findUsersWithoutProfile` spójność rekordów oraz logowanie.
6. Przywróć ruch i usuń lokalne kopie robocze snapshotu.

---

## 6. Monitoring błędów, logów i wydajności

### Convex (backend)
- **Logi na żywo:** `npx convex logs --prod` (błędy walidacji `ConvexError`, wyjątki nieobsłużone, błędy HTTP actions `/files` i `/api/auth/*`).
- **Analiza zdrowia i kosztów (72 h):** `npx convex insights --prod` — monitorować:
  - konflikty transakcji (OCC contention),
  - funkcje zbliżające się do limitów odczytu dokumentów / bajtów,
  - wzrost liczby błędów `429` lub `403 INVALID_ORIGIN`.
- **Zewnętrzne logi:** skonfigurować Convex Log Streams (Datadog / Axiom / webhook) w ustawieniach projektu produkcyjnego.

### Next.js (frontend i trasy API)
- Monitorować błędy serwera i klienta (np. integracja z Sentry lub logi platformy hostingowej Vercel/Node).
- Alerty operacyjne:
  - skok odpowiedzi `5xx` na `/api/auth/*` lub `/api/files`,
  - niepowodzenie synchronizacji sesji (błędy `getToken()` / `INVALID_ORIGIN`),
  - cykliczny check dostępności `/login` (HTTP 200) oraz przekierowania `/` (HTTP 307 → `/login`).

---

## 7. Wycofanie wdrożenia (Rollback)

### Zasada kompatybilności schematu
Wszelkie zmiany w `convex/schema.ts` należy wdrażać w modelu **expand → migrate → contract** (najpierw dodawać pola opcjonalne / nowe indeksy, usuwać stare dopiero po potwierdzeniu stabilności kolejnego wydania). Dzięki temu kod z poprzedniego commita pozostaje kompatybilny ze schematem bazy.

### Procedura rollbacku
1. **Frontend (natychmiastowy):** przywróć poprzedni deployment na hostingu (np. Vercel Instant Rollback lub ponowne uruchomienie poprzedniego artefaktu obrazu/buildu).
2. **Backend Convex:**
   ```sh
   git checkout <ostatni-stabilny-sha>
   npx convex deploy
   ```
   (Z potwierdzeniem docelowego deploymentu produkcyjnego.)
3. **Dane (tylko w przypadku uszkodzenia danych przez nieudaną migrację):** wykonaj procedurę z sekcji 5 z użyciem snapshotu wykonanego w kroku B przed wdrożeniem.
4. Po rollbacku zweryfikuj logowanie, pobieranie plików oraz brak wzrostu błędów w `npx convex logs --prod`.
