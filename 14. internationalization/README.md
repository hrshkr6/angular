# Internationalization (i18n) in Angular (v17+)

## Core Concept
Internationalization (i18n) is the process of designing and developing an application in a way that enables it to be adapted for various languages and regions without requiring changes to the source code. Localization (l10n) is the subsequent process of adapting the i18n'd application for a specific locale (language and region).

Angular provides a robust built-in i18n system that allows you to:
-   Mark text and attributes in templates for translation.
-   Extract marked text into translation files.
-   Build the application for multiple locales, each with its translated content.
-   Display locale-specific data formats (dates, numbers, currencies) using pipes.

### 1. Marking Text and Attributes for Translation (`i18n` attribute)

The foundation of Angular's built-in i18n is the `i18n` attribute. You apply it to any HTML element or component to mark its content for translation.

#### a. Basic Text Translation
```html
<!-- app.component.html -->
<h1 i18n>Welcome to our International App!</h1>
<p i18n>This is a paragraph that needs to be translated.</p>
```

#### b. Adding Context for Translators (Meaning and Description)
Translators need context to provide accurate translations. You can add a `meaning` and `description` to the `i18n` attribute.

*   **`meaning|description`**:
    *   `meaning`: A string that uniquely identifies the translation unit in all translation files. Use to differentiate identical text strings that have different meanings or contexts.
    *   `description`: Provides additional information or context for the translator.

```html
<button i18n="close button|Text on a button to close a dialog">Close</button>
<h2 i18n="site.greeting|User greeting on the homepage">Hello, User!</h2>
```

#### c. Translating Attributes (`i18n-attr`)
You can also mark attributes for translation using the `i18n-attr` syntax, where `attr` is the name of the HTML attribute (e.g., `title`, `placeholder`, `alt`).

```html
<img src="assets/logo.png" i18n-alt="logo|Alt text for the company logo" alt="Company Logo">
<input type="text" i18n-placeholder="search.input.placeholder|Placeholder text for search input" placeholder="Search...">
```

#### d. Interpolation in Translations (`{{ expression }}`)
When translated text contains dynamic content (interpolations), Angular's i18n system handles it. The interpolation placeholders will appear in the translation file.

```html
<p i18n>Hello, {{ userName }}!</p>
<p i18n="item.count|Message displaying number of items in cart">You have {{ itemCount }} items in your cart.</p>
```
The translator will see placeholders like `Hello, <ph name="INTERPOLATION" />!` and can move them as needed.

---

### 2. Pluralization and Alternates

Angular's i18n provides powerful mechanisms for handling pluralization rules and value-dependent messages.

#### a. Pluralization (`i18n-plural`)
Uses the ICU (International Components for Unicode) message format to handle different plural forms based on quantity.

```html
<p i18n="unread.messages|Number of unread messages in inbox">
  {messageCount, plural,
    =0 {You have no new messages.}
    =1 {You have one new message.}
    other {You have {{ messageCount }} new messages.}
  }
</p>
```
```typescript
// In component.ts
messageCount: number = 0; // Test with 0, 1, 5
```

#### b. Alternates (`i18n-select`)
Uses the ICU message format to select a message based on the value of a variable (e.g., gender, status).

```html
<div i18n="gender.greeting|Greeting message based on gender">
  {gender, select,
    male {Hello Sir!}
    female {Hello Madam!}
    other {Hello there!}
  }
</div>
```
```typescript
// In component.ts
gender: 'male' | 'female' | 'other' = 'male'; // Test with 'male', 'female', 'other'
```

---

### 3. Translation File Generation and Usage

#### a. Extracting Translation Messages
The Angular CLI `extract-i18n` command scans your templates for `i18n` attributes and extracts them into a translation source file.

```bash
ng extract-i18n --output-path src/locale --format xlf --output-file messages.xlf
```
*   `--output-path`: Directory where the translation file will be saved.
*   `--format`: Output format (xlf, xlf2, xmb, json). XLIFF (`.xlf`) is a common XML-based format.
*   `--output-file`: Name of the generated file.

#### b. Translation File Formats
*   **XLIFF (XML Localization Interchange File Format)**: An XML-based format commonly used by professional translation tools.
    ```xml
    <?xml version="1.0" encoding="UTF-8" ?>
    <xliff version="1.2" xmlns="urn:oasis:names:tc:xliff:document:1.2">
      <file source-language="en-US" datatype="plaintext" original="ng2.template">
        <body>
          <trans-unit id="welcomeMessage" datatype="html">
            <source>Welcome to our International App!</source>
            <note priority="1" from="description">User greeting on the homepage</note>
            <note priority="1" from="meaning">site.greeting</note>
            <target>Willkommen zu unserer internationalen App!</target>
          </trans-unit>
          <!-- ... other translation units ... -->
        </body>
      </file>
    </xliff>
    ```
    Translators fill in the `<target>` tags.
*   **XMB/XTB (XML Message Bundle/Translation Bundle)**: XMB is an XML format, XTB is a compact version used at runtime. Often used for Google's internal i18n processes.
*   **JSON**: A simpler format, sometimes used for smaller projects or by custom tools.

#### c. Building for Multiple Locales (`--localize`)
Angular CLI's `localize` option builds separate bundles for each locale, embedding the translations directly into the application code. This is the recommended approach for optimal performance and SEO.

1.  **Configure `angular.json`**:
    Add `i18n` configuration to `angular.json` under the `projects.[your-app-name].i18n` section.

    ```json
    "i18n": {
      "locales": {
        "fr": {
          "translation": "src/locale/messages.fr.xlf" // French translation file
        },
        "es": {
          "translation": "src/locale/messages.es.xlf" // Spanish translation file
        }
      }
    }
    ```
    And then define locale-specific configurations under `projects.[your-app-name].architect.build.configurations`.

    ```json
    "configurations": {
      "production": {
        // ...
      },
      "fr": {
        "localize": ["fr"] // Build for French locale
      },
      "es": {
        "localize": ["es"] // Build for Spanish locale
      }
    }
    ```

2.  **Run Build/Serve with `localize`**:
    ```bash
    # Build all configured locales
    ng build --localize

    # Build a specific locale (e.g., French)
    ng build --configuration=fr

    # Serve a specific locale
    ng serve --configuration=fr --open
    ```
    When `ng build --localize` is run, it generates a separate build directory for each locale (e.g., `dist/project-name/fr`, `dist/project-name/es`), each containing the application with its respective translations.

---

### 4. Locale Data and Formatting

Angular's built-in pipes automatically format dates, numbers, currencies, and percentages according to the active locale.

#### a. Registering Locale Data
For locales other than `en-US`, you need to import and register their locale data.

```typescript
// main.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app.component';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr'; // Import French locale data
import localeEs from '@angular/common/locales/es'; // Import Spanish locale data
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { DEFAULT_CURRENCY_CODE, LOCALE_ID } from '@angular/core';

// Register locale data for French and Spanish
registerLocaleData(localeFr, 'fr');
registerLocaleData(localeEs, 'es');

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes),
    // Provide the active locale ID for the current build
    { provide: LOCALE_ID, useValue: 'fr' }, // Set to 'fr' for the French build
    { provide: DEFAULT_CURRENCY_CODE, useValue: 'EUR' } // Set default currency code for the locale
  ]
}).catch(err => console.error(err));
```

#### b. Using Locale-Aware Pipes
```html
<p i18n>Date: {{ today | date:'fullDate' }}</p>       <!-- Formats for 'fr' or 'es' based on LOCALE_ID -->
<p i18n>Price: {{ productPrice | currency }}</p>    <!-- Formats currency for 'fr' with 'EUR' -->
<p i18n>Percentage: {{ discount | percent }}</p>
```
```typescript
// In component.ts
today = new Date();
productPrice = 1234.56;
discount = 0.25;
```

---

### 5. Directionality (RTL/LTR)

For languages like Arabic, Hebrew, or Persian, content is read from Right-to-Left (RTL). Angular applications need to adapt.

*   **HTML `dir` attribute**: Set `dir="rtl"` on the `<html>` or `<body>` tag. Angular components automatically pick up this direction.
*   **Angular CDK BiDi module**: For more complex directional adjustments within components.

```html
<!-- index.html (for an RTL locale build) -->
<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <!-- ... -->
</head>
<body>
  <app-root></app-root>
</body>
</html>
```

---

### 6. Third-Party i18n Libraries (Brief Mention)

While Angular's built-in solution is powerful for static content, third-party libraries offer more flexibility for dynamic content and runtime translation loading.

*   **`ngx-translate`**: A popular choice for dynamic translation loading, allowing users to switch languages at runtime without a full page reload or rebuilding the app.
*   **Transloco**: A newer, highly performant and feature-rich internationalization library for Angular, supporting lazy-loading of translation files, pluralization, etc.

---

## The "Industry" Way
-   **Angular's Built-in for Static Content**: For applications where translations are primarily static text embedded in templates, Angular's built-in i18n system (`i18n` attribute, `localize` CLI command) is the most performant and SEO-friendly approach, as it generates separate, pre-translated bundles.
-   **Third-Party for Dynamic Needs**: If your application requires dynamic translation loading (e.g., users switching languages at runtime without a page refresh) or has very complex translation management needs, a library like Transloco or `ngx-translate` is often preferred.
-   **Translation Management Systems (TMS)**: Integrate your `xlf` or `json` translation files with professional TMS platforms (e.g., Lokalise, Phrase, Crowdin) for efficient collaboration with translators.
-   **Context is King**: Always provide `meaning` and `description` to `i18n` attributes to help translators understand the context of the text.
-   **Locale Negotiation**: Implement logic to detect the user's preferred locale (e.g., from browser settings, user profile, URL parameter) and serve the appropriate localized build.
-   **Test All Locales**: Regularly test your application in all supported locales to catch layout issues, truncated text, or incorrect formatting.

---

## Common Pitfalls
-   **Forgetting `i18n` Attribute**: Any text not marked with `i18n` will not be extracted and thus not translated.
-   **Bundle Bloat (if not using `localize`)**: If you don't use `ng build --localize`, and try to load all translations at runtime, your initial bundle size can become very large. `localize` generates separate, small bundles per language.
-   **Missing `LOCALE_ID`**: For locale-aware pipes to work correctly, `LOCALE_ID` must be provided for the active locale.
-   **Context-less Translations**: Translators receiving just text strings without `meaning` or `description` are prone to making errors or providing suboptimal translations.
-   **Layout Breakage**: Translations can be significantly longer or shorter than the source text, leading to UI elements overflowing or breaking layouts. Design with flexibility in mind.
-   **Hardcoded Text**: Avoiding `i18n` and hardcoding text strings makes the application impossible to internationalize without code changes.
-   **Neglecting Directionality (RTL)**: For RTL languages, simply translating text is not enough; the layout, icons, and text direction need to be adapted.
-   **Testing Only `en-US`**: Assuming i18n works if it looks good in the default language is a common mistake.
