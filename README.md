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