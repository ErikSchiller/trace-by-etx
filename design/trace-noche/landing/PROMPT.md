# TRACE: Noche landing page and three looks

Two pieces of work, in separate stages. Same rules as `design/trace-noche/PROMPT.md` section 2: never lose user data, no green, stay on `redesign/noche`, never touch or push `main`, don't push any branch until I say so, strings through i18n in ES and EN. Talk to me in Spanish and show me screenshots.

**Order matters.** Finish and commit whatever Noche phase is in progress first. Then:

- **Stage A, landing page:** can be done as soon as the current phase is committed.
- **Stage B, looks inside the app:** only after Noche Phase 4 is finished and approved. One of the looks is light, and any colour still hardcoded in a component will be unreadable on it.

## Reference

`design/trace-noche/landing/reference/` is a working prototype I approved. Serve that folder over HTTP and use it before writing code.

- `index.html` + `landing.js`: the landing page
- `app.html` + `app.js`: the app with the look picker, rotation and Pro lock. Open `app.html` and switch "Ver como usuario" between Gratis and Pro.
- `noche.webp`, `niebla.webp`, `hielo.webp` (the image for Cristal): original artwork, free to use

Read all four source files in full. Take values from them. As before, port the design into clean typed components; don't copy the prototype's code style.

---

# Stage A: landing page

Replace `src/pages/LandingPage.tsx` with the prototype's design, split into small components with their own CSS file.

## The idea

One mountain sits behind the whole page and the camera moves as you scroll. The same `requestAnimationFrame` loop that eases the camera also sets the veil and draws the route. Port `CAM`, `measure`, `target` and `frame` from `landing.js`. The route SVG lives **inside** the camera element, so it always stays glued to the mountain.

## Sections, in order

1. **Hero.** Headline left, summit right, one button. On phones the summit rises below the button.
2. **Live demo.** The real interface inside the page, with tabs that drive it. Ship the prototype's `app.html` and `app.js` as static files in `public/demo/`, loaded with `/demo/app.html#demo` in a lazy iframe. In that shipped copy remove the "Ver como usuario" bar and check that it matches the final app; update it if something differs. The cover button stops the iframe from trapping scroll: keep it, and it returns when the demo leaves the screen. Check `event.origin` on both sides of `postMessage`.
3. **Prop firm names** as plain text. No logos.
4. **The climb.** Sticky section where the route draws from Fase 1 to Payout as you scroll.
5. **Reports.** Tap a day to read what is behind it.
6. **Daily Flow.** Tick the four steps and the streak goes from 12 to 13.
7. **Looks.** Choosing one changes the entire page and the demo.
8. **TRACE IA**, in indigo, marked as coming in early 2027. Keep the existing waitlist button and modal here. First check where the emails actually go. If they are not saved anywhere I can read, tell me and don't show the button yet.
9. **Pricing**, 10. **FAQ**, 11. **Closing**, 12. **Footer.**

## Real data and honest copy

- Prices, limits and plan names come from `src/config/plans.ts`. Don't duplicate numbers.
- The old page claims "+10K operaciones registradas". That figure isn't real: delete it. Never add user counts, testimonials or ratings.
- `getFounderSpotsRemaining()` only counts purchases in the visitor's own browser. Say "Solo 100 plazas" and don't show a "remaining" number anywhere on the marketing site.
- Every figure in a demo or chart keeps its "datos de ejemplo" label.
- Social links come from `src/config/social.ts`. Legal links go to the existing routes. "Empezar gratis" goes to `/register`, "Entrar" to `/login`.
- Mention Niebla and Cristal on the landing and in pricing **only once Stage B has shipped**. Until then build the section behind a single constant, `LOOKS_LIVE = false`, which also hides the Pro bullet.

## The other public pages

Restyle the shared `Navbar`, `Footer`, `primitives` and `CookiesBanner` in the same system, so Precios, FAQ, Funciones, Brokers, Roadmap, Changelog, legal pages, Login and Register all match. They use a fixed Noche scene with a dark veil and glass surfaces, with no camera movement. Replace the emoji icons in the nav menus with lucide icons. Keep every route, and update old links such as `/#diario` or `/#score` that no longer have a target.

## Direct links are broken in production

There is no SPA rewrite on Vercel, so opening or reloading `/register`, `/precios` or `/dashboard` directly returns 404. That would break signups from my videos. Add a `vercel.json` rewrite to `index.html` that still lets static files, including `/demo/*`, be served normally. Include it in this stage and tell me how to test it on a preview deployment.

## Speed and quality

- Largest paint under 2.5s on a mid-range phone. Preload only `noche.webp`, serve a smaller version of the images to phones, and load the other two only when a look is chosen or its section is near.
- The page must not import the authenticated app's code. Lazy-load the heavy routes, including the Dashboard, if they are in the main bundle.
- The scroll loop stops when nothing moves. Read layout only in `measure`, not on every frame.
- With reduced motion: no camera easing, no reveals, route shown complete.
- Text contrast at least 4.5:1 at every scroll position. 390px wide with no horizontal scroll.
- Update the title, description and Open Graph text and create a 1200x630 image from the hero for `og-image.png`, which is referenced today but doesn't exist in `public/`.

**Then stop** and show me every section on desktop and phone next to the reference.

---

# Stage B: three looks in the app

A look is a full set of tokens plus a background image. Layout, navigation, spacing and motion stay identical in all three.

| Look | Image | Who |
|---|---|---|
| Noche | `noche.webp` | Everyone, and the default |
| Niebla (light) | `niebla.webp` | Pro, Pro AI, Founder |
| Cristal (blue) | `hielo.webp` | Pro, Pro AI, Founder |

## Tokens

Set `data-look` on `<html>` and define the values under `[data-look='niebla']` and `[data-look='cristal']`, mapped from the prototype's `body.niebla` and `body.cristal`. Include the veil, tiles, popovers and shadows. Also:

- In both of these looks, text on the scene and text on cards have different colours (`--ink` and `--gink` in the prototype). Add tokens for text on cards and use them everywhere.
- Move every remaining hardcoded colour in the authenticated app to tokens, charts included. Search for hex, `rgb(` and `white`/`#fff`.
- `--blue-text` mixes the accent with white, which fails on a light card. Mix it with black in Niebla and Cristal. The custom accent colour in Settings must stay readable in all three.
- Set `color-scheme` and the `theme-color` meta per look.
- Don't change the exportable PnL cards or their colours.

## Choosing and rotating

A mountain button in the top bar opens the "Aspecto" window from the prototype. Add the same control to Settings and to the command palette. Three previews, then "Cambiar solo" with three modes:

- **Fijo:** always the chosen one.
- **Cada día:** Noche, Niebla, Cristal in turn, changing with the user's local date.
- **Según la hora:** Niebla 7:00 to 14:00, Cristal 14:00 to 20:00, Noche the rest, in local time.

Choosing a look by hand returns to Fijo. The change fades over about 0.9s and doesn't replay entry animations. An automatic change must never happen while a modal is open or someone is typing: wait until the next navigation. When a look is about to change, load its image first and then fade.

## Pro

- Add a `looks: boolean` feature to `PlanFeatures` in `plans.ts` (false for free, true for the rest) and check it with `usePlan().canDo('looks')`. Add it to the pricing page.
- Free users see the previews with a Pro tag. Tapping one shows it across their own app for 12 seconds, with a bar offering "Volver" and "Pasar a Pro", which opens the existing `UpgradeModal`. Rotation is visible but locked.
- Save the choice in a **new, separate** persisted store, `trace-look` (`look`, `mode`). Don't modify the settings store.
- Work out the look on screen from the plan plus the saved choice. If someone drops to free they see Noche, but the saved choice stays and comes back if they return to Pro.
- Apply the look before the first paint so there is no flash of Noche on load.

## Check before showing me

1. Type check and build pass.
2. Screenshots of **every** authenticated route in the three looks, at 1440 and 390, including empty states, modals, popovers, tooltips, charts, locked panels and toasts. Look at each one and fix anything unreadable.
3. Contrast of at least 4.5:1 for text, measured on the scene and on cards, in all three.
4. Test rotation by faking the clock: 6:59, 7:00, 14:00, 20:00 and midnight.
5. Test free, Pro, and Pro to free to Pro.
6. My trades, notes and settings are untouched after a reload.

Then set `LOOKS_LIVE = true`, commit, and show me the result. If something doesn't work, say so plainly.
