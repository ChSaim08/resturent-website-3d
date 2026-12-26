# Build plan: Shaam

Background and reasoning: [RESEARCH.md](RESEARCH.md).

## 1. The restaurant (fictional)

**Shaam (شام)** is Urdu for evening. Always spelled with a double "a", because "sham" means "fake" in English.

- **Where:** a rooftop in the old city of Lahore. No street address, and no claim to be next to a named landmark
- **Food:** charcoal grill, slow karahi, bread from the tandoor
- **Hours:** Tuesday to Sunday, 17:30 to midnight. Last food order 23:00. Closed Monday
- **Voice:** a generous host. "Come hungry. Bring everyone."
- **Line:** "The evening is ready."

A web search found no Lahore restaurant with this name; that is not a trademark check. The footer will say the restaurant is a fictional portfolio project. No invented awards or reviews, and no real-looking phone number.

### Draft menu

Prices are illustrative.

| Section | Dish | Rs | Diet |
|---|---|---|---|
| First bites | Dahi bhalla: lentil dumplings, yoghurt, tamarind | 750 | Vegetarian |
| | Masala corn, lime, chilli | 550 | Vegan |
| From the coals | **Chicken tikka boti, the signature** | 1,650 | |
| | Beef seekh kebab, green chutney | 1,750 | |
| | Lamb chops, black pepper, lemon | 3,400 | |
| | Paneer tikka, charred peppers | 1,550 | Vegetarian |
| The karahi | Chicken karahi, tomato, ginger, green chilli | 2,400 | |
| | Mutton karahi, black pepper | 3,600 | |
| | Chana masala, pickled onion | 1,250 | Vegan |
| | Daal tadka, garlic, cumin | 1,150 | Vegetarian |
| Rice and bread | Chicken biryani, raita | 1,450 | |
| | Garlic naan | 220 | Vegetarian |
| | Tandoori roti | 90 | Vegan |
| To finish | Pistachio kulfi | 650 | Vegetarian |
| | Gulab jamun | 550 | Vegetarian |
| | Doodh patti chai | 350 | Vegetarian |

Dishes may change to match the best photos available. A photo must show the dish it is attached to.

## 2. Design

**Colour follows the clock**

| Time | Scene | Background | Text |
|---|---|---|---|
| 17:30 | The rooftop opens | Hazy sky blue `#CFE0EA` | Deep aubergine `#2B1430` |
| 18:30 | First bites | Marigold `#F5B83D` | Deep aubergine |
| 20:00 | The coals | Ember `#E8502A` | Deep aubergine, large text only |
| 21:30 | The long table | Aubergine `#3A1A40` | Pale butter `#FBEFC6` |
| 23:30 | Chai and last orders | Midnight `#101B3D` | Pale butter |

Colours blend only in the gaps between scenes, so text never passes through an unreadable halfway shade.

**Type:** *Imbue*, tall and dramatic, for English headlines. *Gulzar*, a Nastaliq typeface, for Urdu. *Schibsted Grotesk* for the menu and text. All free on Google Fonts. English headlines get gradually heavier as night falls.

**Logo:** SHAAM with شام. A small sun sits beside the name and sinks in the navigation as you scroll; at 23:30 a crescent moon replaces it.

**Urdu:** used with care, for the logo, scene titles and dish names, always beside English. Please check my wording if you read Urdu.

**No clichés:** no mandala patterns, fake gold, truck-art clip art or ornate borders.

**Photos:** free-licence stock, mainly Unsplash, graded to look like one evening.
- My quick search found a very good shot of skewers smoking over coals, so that is the signature scene
- General Pakistani food has a large selection; seekh kebab had only 6 results
- The first Lahore sunset results were ordinary, so the opening photo needs the most searching
- Hands and rooms over recognisable faces; every source recorded in `CREDITS.md`

## 3. The home page, scene by scene

| Time | What you see | What moves |
|---|---|---|
| **17:30** | A 3D old city at sunset with SHAAM as a bulb-lit cinema sign, شام, Reserve button, tonight's status | Name settles into place; sky drifts slightly |
| **18:30** | First bites in an off-centre photo layout | Photos pass at different depths |
| **20:00** | Skewers stay in place while marinade, coals, smoke and bread are told in turn | Pinned sequence driven by scroll; light drifting smoke |
| **21:30** | The long table: karahi, naan, friends, private events | Sideways gallery; an ordinary swipe on phones |
| **23:30** | Chai, hours, location, reservation invitation | Lanterns glow one by one; the moon rises |

**Other pages:** Menu, Our Story, Private Events, Visit, and a 404 ("The coals are out").

**On every page:** Reserve panel, full-screen menu, phone action bar (Menu, Location, Reserve), page transitions.

**The two interactive pieces**
- **Menu:** a large type-led list with English and Urdu names. Hover, keyboard focus or tap reveals the dish photo. Vegetarian and vegan filters rearrange the list smoothly. Prices never hide.
- **Reserve:** guests, date, time, details, confirmation. The panel takes the colour of the chosen hour. It knows Mondays are closed, handles errors, and clearly says it's a demo. Nothing typed is sent or stored.

## 4. Technology

Next.js 16.5.3, React 19.3.1, Tailwind CSS 4.3.3, GSAP 3.15.1, Lenis 1.3.32, and Playwright 1.66.1 for testing (current on npm, 25 December 2026). TypeScript will be whichever version the Next.js installer selects.

```
app/           pages: home, menu, story, private-events, visit, 404
components/
  scenes/      the five home page scenes
  menu/        dish list, filters, photo reveal
  reserve/     booking panel and steps
  site/        navigation, phone bar, footer, logo
content/       menu, hours and copy, separate from the design
lib/           opening hours, motion settings
public/images/ graded photos
```

Rules: one shared animation setup; Lenis on desktop only; the site reads properly with animation off. 3D scenes (three.js, in `lib/three/`) load only when needed, draw only while visible, and always have a drawn version underneath.

## 5. Build order

1. **Look and photos.** Project, colours, type, logo, and the 17:30 opening scene on phone and desktop. Photo shortlist shown before any download.
   **Your check: is this the look?**
2. **The whole evening, still.** All five scenes with real copy and photos, no animation. It must already look excellent.
3. **Menu and Reserve.** Fully working on phone and by keyboard.
4. **Motion.** Colour shift, sun and moon, smoke, coals sequence, gallery, page transitions.
   **Your check: does it feel right?**
5. **Remaining pages.** Our Story, Private Events, Visit, 404.
6. **Polish and testing.** Phone, tablet, desktop; Chrome, Safari and Firefox engines; reduced motion; speed; accessibility; search and sharing data.

**Status:** steps 1 to 5 are done, plus a visual upgrade the client asked for before testing: a detailed 3D city for the opening and nightfall (brick, balconies, shutters, a laid table, real light), headlines that sit inside those scenes, a 3D charcoal grill for "Follow the smoke" (coals catch, skewers cook, the camera ends on the plate), a 3D chai ending (the kettle pours, gulab jamun, the lamps go off until midnight), a 3D event rooftop, the 3D شام on Our Story, headlines that rise line by line, a curved gallery with angled cards (the client prefers it to a straight one), and sparks. The client did not like clock times as decoration: they appear only in the opening hours and the booking form. Phones have their own version: scenes fill the screen, a bar on the bottom edge holds Home, Menu, Find us and Reserve with yellow only on the current one, booking is a sheet that slides up, the camera takes its own path, and every pictured dish shows a thumbnail. Step 6 is done in Chrome: five separate checks, then fixes and retests. Still open: a real iPhone, Safari, Firefox and a real screen reader. Very short screens, data saving and failed 3D switch the whole page to photos. The final menu lives in `content/menu.ts` and replaces the draft table above. Photo sources are in `CREDITS.md`.

## 6. Done means

- Main content within 2.5 s and layout shift under 0.1 in a simulated mobile test
- Lighthouse 90+ for performance and 100 for accessibility
- Booking and menu work entirely by keyboard and by touch
- Urdu displays correctly, right to left, without clipped letters
- No sideways overflow at 360 px, no console errors
- Every photo credited and every dish photo accurate
- Publishing online is a separate step, only when you ask
