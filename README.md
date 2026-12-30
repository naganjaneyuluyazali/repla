# Repla — location-based community experiences

Repla is a community-first web app concept for sharing experiences about specific places, with separate feeds for **Local Life** and **Travel Discoveries**.

## Current prototype
- Switch between **Home base**, **Work area**, and optional **Travel destinations**.
- Keep **Local Life** and **Travel Discoveries** as separate experience types.
- Choose a city/area and explicitly subscribe to experience categories.
- Follow individual branches independently through **My Stores**.
- Browse a branch page with both experience types clearly labelled.
- Choose the experience type when creating a post.
- Location profiles, category subscriptions, followed places, and demo posts are stored in the current browser using localStorage.
- Sample posts are explicitly labelled as sample content.

## Important limitations
This is still a browser-only prototype. Changes are stored on this device and are not shared with other users. There is no connected authentication, shared database, live business directory, or real cross-user feed yet. The current store and experience listings are sample/demo data, not verified real branch listings or customer reviews. Use an area or town for location discovery; do not enter a full home address into this demo.

## GitHub Pages deployment
The app is deployed through the GitHub Actions workflow in `.github/workflows/pages.yml`. After pushing to `main`, check the Actions tab and wait for the Pages deployment workflow to succeed.

## Google Maps nearby places integration

The signed-in discovery feed includes a Google Maps-powered nearby places panel with an interactive map and a matching place list. It uses the selected area's subscribed categories; Near Home and Near Work use the registered postcode and town, while Travel uses a town/city/postcode entered by the user. Search is currently limited to approximately 5 km around the geocoded centre.

### Configure the browser key

1. In Google Cloud, select/create a project, configure billing as required, and enable **Maps JavaScript API** and **Places API (New)**.
2. Create a browser API key. Restrict its application to **Websites** and add `https://naganjaneyuluyazali.github.io/*`. Add `http://localhost:5173/*` only if you need local development.
3. Restrict the key to the Maps JavaScript API and Places API (New). Review usage quotas and billing alerts.
4. In GitHub, open **Settings → Secrets and variables → Actions → New repository secret**. Name it `VITE_GOOGLE_MAPS_API_KEY` and paste the browser key value.
5. Push a commit to `main` or manually run the **Deploy Repla to GitHub Pages** workflow. The build reads the secret as a Vite environment variable; the key is not committed into the repository.

Important: a browser API key must be delivered to the browser, so it is visible in the deployed page's network requests. Protect it with website and API restrictions and usage limits; a GitHub secret prevents source-control exposure but does not make a browser key confidential. Do not put a service-account key or server-side secret in this setting.

Until the secret is configured and a successful deployment completes, Repla will show setup guidance rather than live place results. Live Google Maps results have not been verified until a valid restricted key is supplied.
