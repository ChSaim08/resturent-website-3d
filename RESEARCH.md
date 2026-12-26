# Restaurant website: research and definition

25 December 2026. Research only. Nothing is built, and the plan comes next.

## 1. What we are building

**A frontend-only website for one restaurant that makes people hungry within seconds and gets them to a table in one tap.**

It has two jobs, in this order:

1. **Look and feel exceptional.** One memorable idea, carried through the whole site.
2. **Answer the visitor quickly.** What's the food, what does it cost, when are you open, where are you, can I book?

"Frontend-only" means the reservation form will be fully designed and will validate input, but it won't send real bookings until it is connected to a service.

## 2. What the best sites do

I opened these sites myself, mostly the homepage and first scroll or two.

| Site | Recognition | Worth taking | Worth avoiding |
|---|---|---|---|
| [Crav Burgers](https://www.cravburgers.shop/) (concept) | Awwwards Site of the Day, 13 Jun 2026, 7.25/10 | Two-colour identity, characterful lettering, huge cut-out burger, a loader with personality ("Toasting the artisan bun...") | Loader still showing after 6 seconds; cookie box covers half the first view |
| [Délice](https://delice.ca/) | Honorable Mention, Sep 2026 | Curved headline over real food; Visit, Reserve, Order and Gift card always in reach | Chat bubble and action bar collide with content |
| [Restaurant Zimmerl](https://www.restaurantzimmerl.at/) | Honorable Mention, Nov 2025 | Distinctive display lettering, disciplined green and copper palette, chef portrait | Two competing booking controls; almost no food in the first view |
| [Baan Tepa](https://baantepabkk.com/) | Nominee, Dec 2026 | Dramatic dish photography, a story for each dish, constant Reservations link, awards shown quietly | Desktop first view was black after 6 seconds |
| [Da Maria](https://damaria-roma.webflow.io/) (template) | Honorable Mention, Apr 2026 | The whole page is a printed menu: one idea, fully committed | Large empty frame while images load |
| [Studenterkilden](https://studenterkilden.dk/en) | Honorable Mention, Aug 2026 | Calm type, clear booking button | First view shows no food or place |
| [Burrito Madre](https://burritomadre.rs/en/) | Honorable Mention, Jul 2026 | Order button always visible | Product images were blank when scrolled to |
| [Qissa](https://www.qissa.co.uk/) | Nominee, Sep 2026 | Real room, strong atmosphere | A full-screen promotional popup interrupts the first scroll |

*My browser window was in the background, which can slow animation and loading. Treat the blank screens as warning signs, not measured load times.*

### The pattern

- **The winners commit to one idea.** A printed menu, a cartoon burger bar, a dark dining room. None wins by piling on effects.
- **Lettering carries the identity.** The strongest four are recognisable from their type alone.
- **Food photography does most of the selling.** Animation supports it.
- **The common weakness is getting in the visitor's way:** loaders, popups, blank images. A site this beautiful that is also instant would stand out.

## 3. What diners need

- 49% of 1,000 US consumers said they would move on if they hit a PDF menu on mobile ([Popmenu](https://get.popmenu.com/toolkit/6-things-diners-wish-restaurant-owners-knew-about-online-ordering)).
- 45% look specifically for food photos ([2019 survey](https://mma.prnewswire.com/media/967462/1MGH_2019_Restaurant_Infographic.pdf?p=pdf)).
- 35% prefer to book through the restaurant's own site ([SevenRooms](https://sevenrooms.com/blog/restaurant-website-design-tips-that-convert/)).

These come from vendors and agencies, and one is old, so they show direction rather than proof. I read them in search summaries, not the full reports.

**Consequence:** a real web-page menu with prices, designed for phones first, and booking always one tap away.

## 4. Recommended concept: "One Evening"

**Scrolling the page moves through one night at the restaurant.** It opens in late-afternoon light as the tables are laid. The light drops as you scroll: first drinks, the kitchen at full speed, the long dinner, last orders. Colour, photography and pace all follow the clock.

Why this one:

- It gives every animation a reason to exist.
- It isn't a reskin of any site above.
- It suits almost any cuisine.
- It depends on colour and photography, so it can stay fast.

**Look:** pale daylight blue and soft butter yellow, deepening to aubergine and midnight blue, with one hot accent like a flame. One expressive display typeface plus one very readable text face.

### Alternatives

- **"The Printed Menu":** the site as a beautiful paper object with bold ink colours and folds. Best for a trattoria, bistro or bakery. Cheapest on photography.
- **"Big Appetite":** loud colour, giant cut-out food, bouncy motion. Best for burgers, tacos or street food. Needs excellent cut-out photos.

## 5. Components

### Signature pieces: where the effort goes

1. **Opening scene.** Full-screen dish or room, the restaurant's name as oversized lettering, booking visible immediately. No blocking loader.
2. **Evening light.** The page's colours shift with scroll from day to night.
3. **Signature dish sequence.** One dish stays in place while its ingredients and story change as you scroll.
4. **Living menu.** Large typographic list. Pointing at, tabbing to or tapping a dish reveals its photo. Filters for vegetarian, vegan and gluten-free. Prices always visible.
5. **Booking panel.** Slides over any page: party size, date, time, details, confirmation.

### Supporting pieces

6. Navigation: compact bar with Menu and Reserve; full-screen menu on phones
7. Fixed bottom bar on phones: Menu, Call, Reserve
8. Chef and kitchen story with a real portrait
9. The room: gallery with varied image sizes
10. Private dining and events
11. Hours and location, with a live "Open now, until 23:00" status
12. Footer with the name at full width
13. Page transitions where a dish photo grows into its own page

### Pages

Home, Menu, Our Story, Private Dining, Visit, plus a designed 404. Booking opens as a panel everywhere.

### Deliberately left out

Popups, chat bubble, custom cursor, autoplay sound, PDF menu, long loader, invented reviews or awards.

## 6. Avoiding the generic AI look

[Two](https://falia.co/en/insights/web-design/spot-ai-built-website/) [guides](https://codexdesign.io/guides/ai-ui-design-tells) broadly agree on the giveaways. Our rules:

- No purple gradients, glowing glass panels or emoji icons
- No cream background with serif headline and terracotta accent, now a cliché and especially tempting for restaurants
- No near-black page with a single acid accent
- No tiny capital labels above every heading, and no 01/02/03 numbering
- No rows of three identical cards
- No fade-up on every section; each animation needs a purpose
- Specific copy: name the farm, the cut, the hours on the fire

## 7. Technology

| Choice | Reason |
|---|---|
| **Next.js 16 + TypeScript** | Current major version; fast pages and built-in image optimisation |
| **Tailwind CSS 4** plus custom CSS | Consistent spacing and colour; custom work for signature pieces |
| **GSAP** with ScrollTrigger and SplitText | Free for commercial use, plugins included ([license](https://gsap.com/standard-license/)) |
| **Native CSS scroll animation** for simple effects | Works across current browsers since October 2026 ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline)); needs a static fallback for older ones |
| **Lenis** smooth scroll, desktop only | A published [case study](https://tympanus.net/codrops/2026/06/10/building-horeca-advanced-motion-design-in-webflow-without-the-performance-trade-offs/) turned it off on mobile |
| **View transitions** for dish photos | An enhancement; I have not confirmed support in every browser |

**No 3D at first.** Great photography beats average 3D food. We can add it later if one moment needs it.

## 8. Quality bar

- Main content visible within 2.5 s, response to taps within 200 ms, layout shift below 0.1 ([Google's "good" thresholds](https://web.dev/articles/vitals))
- Hero text and booking button usable before any animation finishes
- Full keyboard use, readable contrast, and a calm version for people who prefer reduced motion
- Pause control on anything that moves automatically for more than 5 seconds ([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html))
- Designed at phone size first, then checked on tablet and desktop
- Restaurant and menu data marked up for search engines

## 9. Biggest risk: photography

No code will make weak food photos look like an award winner. We need roughly 15 to 20 images with consistent lighting: 1 or 2 hero shots, 8 to 10 dishes, 3 or 4 of the room, 2 or 3 of people and kitchen.

- **Best:** real photos of the restaurant
- **Good for a demo:** carefully chosen licensed stock, colour-graded to match
- Stock dishes must be replaced before a real restaurant launches, because guests should see the food they will get

## 10. To settle before planning

1. Is this a real restaurant or a portfolio/demo project?
2. Name, cuisine, city and price level?
3. Do you have photos, a logo or a menu?
4. Which concept: One Evening, The Printed Menu or Big Appetite?

If it's a demo, I can invent the name, menu and story.
