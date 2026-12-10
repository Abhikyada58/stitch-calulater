# Stitch Cost Calculator

An offline-capable React calculator for embroidery costing. SADI and SUAT keep separate material inputs and margins in browser localStorage. All arithmetic runs in the browser.

## Development

Use Node.js 20.19+ on the Node 20 line, or Node.js 22.12 or newer.

```sh
npm install
npm run dev
```

If Windows PowerShell blocks the npm launcher script, use `npm.cmd` in the same commands.

## Production build and local preview

```sh
npm run build
npm run preview
```

Vite writes the static site to `dist/`. The production preview includes the service worker. Open the URL printed by Vite while online and wait for the service worker to finish installing before testing offline.

## Install the app

- On supported desktop and Android browsers, open the deployed HTTPS site and click **Install App**. You can also install from the browser menu when the browser offers it.
- On iPhone or iPad, open the site in Safari, tap **Share**, choose **Add to Home Screen**, and tap **Add**.
- Launch from the installed app icon to use standalone mode. The install button disappears in standalone mode or after the browser reports installation.
- The service worker caches the application for offline use and updates it automatically when a revised build is available. Calculator inputs stay in the browser profile and origin where they were entered.

## Deploy to Vercel

Import the project repository into Vercel. Select the **Vite** framework preset, set the build command to `npm run build` and the output directory to `dist`. Deploy and use the HTTPS URL. The app expects to be served from the root of its domain.

## Deploy to Netlify

Import the repository into Netlify. Set the build command to `npm run build` and the publish directory to `dist`. You can also run the build locally and upload `dist` using Netlify’s manual deployment. Use the HTTPS deployment URL.

## Calculations and files

To export a PDF, select SADI or SUAT and click **Download PDF**. The app downloads a one-page A4 report with all sections and the grand total summary for the selected tab. The filename includes the available design details and tab, for example `om design number 89 suat.pdf`. **Print** opens the browser print dialog.

The Stitch row multiplies stitch count, head count and the price per 1,000 stitches, then divides by 1,000. The 2mm-Bits, 4mm-Pips and 3mm-Pals rows multiply stitch count, head count and unit price. The calculator sums the four row totals, adds the section margin, then applies the overall margin to the sum of the resulting section amounts. Display rounding is to two decimal places in Indian Rupees. Inputs accept up to 24 characters of non-negative decimal notation. Empty inputs and margins calculate as zero.

- `src/calculator.js` defines the sections and calculations.
- `src/storage.js` validates and restores saved inputs.
- `src/main.jsx` contains the shared React calculator components.
- `src/styles.css` imports Tailwind CSS and defines the app theme, responsive layout and print styles.
- `vite.config.js` configures the React and Tailwind plugins, PWA manifest and caching.
- `public/icons/` contains the standard and maskable app icons.

For future Android distribution, use an HTTPS production deployment with the generated manifest and icons. A Trusted Web Activity also requires a signed Android package and Digital Asset Links for the deployed domain.

