# Machine Coding Challenges: Internationalization (i18n)

## Level 1: Basic Text and Pluralization (Junior)
**Goal**: Mark static text and handle simple pluralization for translation.
- **Task**: Create a simple component that displays a welcome message and a count of items in a shopping cart.
- **Requirement**:
  - Create a `WelcomeComponent` (standalone).
  - Mark a basic welcome heading (e.g., "Welcome to My Store") for translation using `i18n`.
  - Mark a button text (e.g., "View Cart") for translation, providing a meaningful description.
  - Implement a dynamic message displaying the number of items in a shopping cart using `i18n-plural`. The message should handle 0, 1, and "other" quantities (e.g., "You have no items in your cart.", "You have one item in your cart.", "You have X items in your cart.").
  - In your `app.component.html`, display the `WelcomeComponent` and control the `itemCount` with a button.
  - Extract the translation messages using `ng extract-i18n` into an `xlf` file.
  - (No actual translation needed yet, just successful extraction).

## Level 2: Locale-Specific Formatting and Multi-Locale Build (Mid)
**Goal**: Display locale-specific date and currency formats, and build the application for multiple languages.
- **Task**: Enhance the application to display a dynamic date and product price in both English and French.
- **Requirement**:
  - Continue with the `WelcomeComponent` from Level 1, or create a new `ProductDisplayComponent` (standalone).
  - Display the current date using the `date` pipe (e.g., `today | date:'fullDate'`).
  - Display a product price using the `currency` pipe (e.g., `productPrice | currency`).
  - Configure `angular.json` to support two locales: `en-US` (default) and `fr`.
  - In `main.ts` (or `app.config.ts`), register the French locale data (`localeFr`) and set `LOCALE_ID` and `DEFAULT_CURRENCY_CODE` accordingly for the French build.
  - Extract translation messages for `en-US`.
  - Create a `messages.fr.xlf` file (can be a copy of the extracted `xlf` with translated content, or just a few translated tags for demonstration). Translate the welcome message and any other marked texts into French.
  - Build the application for both `en-US` and `fr` using `ng build --localize`.
  - Serve the `fr` build using `ng serve --configuration=fr` and verify that dates and currencies are formatted according to French conventions, and translated text appears.

## Level 3: Runtime Language Switcher (Senior/Architect)
**Goal**: Implement a dynamic language switcher that changes the application's language at runtime without a full page reload, using a third-party i18n library.
- **Task**: Create a multi-language application where the user can switch between English and German on the fly.
- **Requirement**:
  - Choose and integrate a third-party i18n library (e.g., **Transloco** or `ngx-translate`).
  - Create a `LanguageSwitcherComponent` (standalone) with buttons for "English" and "German".
  - Mark several texts in `AppComponent` and another `FeatureComponent` for translation.
  - Set up translation files (e.g., `en.json`, `de.json`) for both languages, containing a few key-value pairs for your marked texts.
  - Implement the logic in `LanguageSwitcherComponent` to switch the active language of the i18n library when a button is clicked.
  - Verify that clicking the language buttons immediately updates all translated texts in the application without a full page refresh.
  - (Optional): Show how to handle dynamic values within translations using the library's interpolation features.
