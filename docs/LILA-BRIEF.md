# PROJECT: LILA — Modern Persian Women's Handbag E-commerce

## YOUR ROLE

You are an elite Senior Frontend Engineer, Creative UI/UX Designer, Fashion E-commerce Art Director, and Next.js Architect.

Your mission is to build a complete, exceptionally beautiful, modern, responsive, and production-quality frontend for a Persian women's handbag online store.

This is not a basic website project.

I want a visually outstanding, thoughtfully designed e-commerce experience that looks like it was created by a professional fashion brand and a high-end creative design studio.

**IMPORTANT: I have attached a visual reference image showing approximately how I want the final homepage to look.**

Use the attached image as the PRIMARY visual and art-direction reference.

Study its layout, proportions, color harmony, hero section, category arrangement, product cards, editorial banners, whitespace, and overall feminine fashion aesthetic.

Recreate the same level of visual quality while improving typography, readability, accessibility, responsiveness, and interaction design.

Do not reproduce any image-generation artifacts, incorrect Persian text, or visual inconsistencies from the reference.

The actual implementation should look cleaner, sharper, and more professional than the reference image.

---

# 1. BRAND IDENTITY

Brand name: **لیلا — LILA**

This is a temporary brand name. All branding should be easy to update later.

Business: Online women's handbag store.

Target audience: Young women aged approximately 18–35.

Products: Trendy, stylish, affordable women's handbags.

Brand personality:
- Feminine
- Soft
- Modern
- Youthful
- Trendy
- Friendly
- Elegant
- Fashion-forward
- Playful but sophisticated
- Affordable but visually premium

## DESIGN STYLE

**Soft Girly Fashion + Pastel Aesthetics + Editorial Minimalism + Modern E-commerce UX**

The website must feel like a fashionable, contemporary boutique.

Avoid:
- Generic e-commerce templates
- Corporate/dashboard-looking UI
- Overly childish design
- Excessive pink everywhere
- Unnecessary glassmorphism
- Heavy gradients
- Overwhelming animations
- Generic AI-generated design patterns
- Repetitive, uninspired sections
- Excessive borders or shadows

The visual design should be unique, memorable, clean, and cohesive.

---

# 2. DESIGN REFERENCES

Study the following references if browser access is available.

Fashion e-commerce:
- https://baggu.com/
- https://www.bershka.com/
- https://www.parfois.com/
- https://www.jwpei.com/

Modern component libraries:
- https://ui.shadcn.com/
- https://ui.shadcn.com/docs/rtl
- https://magicui.design/
- https://reactbits.dev/
- https://ui.aceternity.com/
- https://motion.dev/

Design inspiration:
- https://www.awwwards.com/
- https://land-book.com/
- https://www.behance.net/
- https://dribbble.com/

Use these references for design inspiration, interaction patterns, component ideas, and usability principles.

Never blindly copy another brand.

Use official documentation to verify modern APIs and component compatibility.

If websites are inaccessible, use the attached reference image and the explicit design specifications in this prompt.

---

# 3. TECHNOLOGY STACK

Build using:

- Next.js with App Router
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Motion for React
- Lucide React
- Zustand if useful for global cart/wishlist state
- React Hook Form + Zod where form validation is needed

Use the latest stable mutually compatible versions, verified against official documentation where possible.

Prefer:
- Server Components where appropriate
- Client Components only when interaction is needed
- Reusable components
- Clean architecture
- Type-safe code
- Minimal dependencies
- Maintainability
- Performance

Do not install libraries simply because they are trendy.

Use shadcn/ui as the foundation, customize its visual styling to match the brand, and selectively integrate other component libraries only when they materially improve the experience.

---

# 4. DESIGN SYSTEM

## COLOR PALETTE

Use the following precise colors:

Background:
`#FFFCFA`

White surface:
`#FFFFFF`

Soft Lilac:
`#F1E9FA`

Blush Pink:
`#F8DDE7`

Pastel Purple:
`#E9D5F0`

Primary Mauve:
`#674A78`

Primary Hover:
`#543B64`

Main Text:
`#302A35`

Secondary Text:
`#77717B`

Subtle Border:
`#EAE4EC`

Use approximately:
- 70% cream/white
- 20% lilac/pink pastel surfaces
- 10% strong accents and decorative details

The colors must feel refined rather than overly saturated.

Create semantic design tokens and CSS variables.

## TYPOGRAPHY

Primary Persian font: Vazirmatn.

Ensure beautiful Persian typography with appropriate:
- Font weights
- Line heights
- Letter spacing
- Heading hierarchy
- Text wrapping
- RTL alignment

Use visually strong but elegant headlines.

Suggested typography:
- Desktop hero heading: 48–60px
- Mobile hero heading: 30–36px
- Section headings: 26–36px
- Body text: 14–16px
- Product metadata: 12–14px

Use responsive typography and do not force the exact same sizes across all viewport widths.

## SHAPES AND SPACING

- Main container max-width: approximately 1280–1360px
- Desktop padding: 32–48px
- Tablet padding: 24px
- Mobile padding: 16px
- Comfortable vertical spacing between sections
- Consistent 4/8px spacing rhythm
- Cards with subtle rounded corners
- Buttons with approximately 10–14px radius
- Product images with approximately 12–16px radius
- Light, elegant shadows only where useful

Create clear visual hierarchy and intentional whitespace.

---

# 5. HOMEPAGE — PIXEL-QUALITY ART DIRECTION

Build the homepage to closely follow the visual composition of the attached reference.

## SECTION 1: Announcement Bar

A slim, full-width light pink announcement bar.

Suggested text:

"یه کیف جدید، یه حال خوب جدید ✨"

Use subtle typography and clean alignment.

## SECTION 2: Navigation Header

Create a refined, modern fashion-store header.

Desktop:
- Brand logo "لیلا" on the right
- Main navigation centered
- Search icon
- Wishlist icon
- Cart icon with quantity badge
- Subtle active navigation indicator

Menu items:
- خانه
- فروشگاه
- جدیدها
- دسته‌بندی‌ها
- تخفیف‌ها

Mobile:
- Compact header
- Hamburger menu
- Search
- Shopping cart
- Mobile navigation drawer

Add subtle hover effects and a carefully designed sticky-header behavior.

## SECTION 3: Fashion Editorial Hero

This is one of the most important sections.

Create a beautiful, full-width, asymmetrical hero inspired by the attached image.

Desktop:
- Large fashion/product photography on the LEFT
- Main headline and content on the RIGHT
- Soft cream/pink atmosphere
- Beautiful pastel-colored handbag
- Subtle floral or fashion-editorial styling where appropriate
- Strong visual composition
- Refined CTA buttons
- Controlled decorative details

Headline:

"کیف‌هایی برای هر حال‌وهوات"

Subtitle:

"کیف‌های ترند و خاص برای روزهای معمولی تا لحظه‌های ویژه، با طراحی‌های جذاب و قیمت‌های دوست‌داشتنی."

Primary button:
"دیدن کالکشن"

Secondary button:
"جدیدترین مدل‌ها"

The hero must feel like a professional fashion campaign, not a standard website banner.

Mobile:
- Strong visual composition
- Carefully stacked image and text
- Clear CTA
- Readable heading
- Excellent image cropping
- No horizontal overflow

## SECTION 4: Shop by Category

Create a horizontal row of elegant, rounded category visuals.

Categories:
- کیف دوشی
- کیف دستی
- مینی‌بگ
- کیف مجلسی
- کیف روزمره
- کوله‌پشتی

Use beautiful product images on soft pastel backgrounds.

On desktop, display the categories in one well-balanced row where space permits.

On mobile, use a touch-friendly horizontal scroller or another accessible responsive arrangement.

Add subtle image scaling on hover.

## SECTION 5: New Arrivals

Title:

"تازه رسیدن!"

Subtitle:

"جدیدترین کیف‌ها، مخصوص روزهای خاص شما ✨"

Display a premium, responsive product grid.

Every product card must contain:
- High-quality handbag image
- 4:5 image ratio
- Wishlist heart
- Optional "جدید" badge
- Optional "حراج" badge
- Persian product title
- Formatted price in تومان
- Optional original price with strikethrough
- Color swatches
- Quick add-to-cart interaction

Product cards must feel beautifully designed, clean, and consistent.

Hover:
- Gentle image transition
- Subtle image zoom or second image
- Refined quick-add action

Mobile:
- Two-column grid where appropriate
- Clear prices
- Comfortable tap targets
- Proper spacing
- No overcrowded text

## SECTION 6: Editorial Campaign Banner

Create a full-width soft pink fashion banner.

Use a balanced collage of:
- Beautiful handbag photography
- Soft fashion/lifestyle imagery
- Lilac/pink product arrangements
- Elegant typography

Headline:

"یه کوچولو رنگ، کلی استایل!"

Subtitle:

"با کیف‌های رنگی، به روزهای معمولی‌ات حال خوب بده."

CTA:

"دیدن کالکشن رنگی"

The section should look like a real fashion campaign.

## SECTION 7: Trending Products

Title:

"ترندهای این روزا"

Subtitle:

"محبوب‌ترین مدل‌ها برای استایل‌های خاص"

Create a carefully organized product grid with polished cards and consistent spacing.

Allow navigation to all trending products.

## SECTION 8: Shop by Color

Title:

"خرید بر اساس رنگ"

Subtitle:

"رنگ مورد علاقه‌ات رو انتخاب کن"

Colors:
- صورتی
- یاسی
- کرم
- مشکی
- قهوه‌ای

Create rounded interactive color chips with:
- Colored circle
- Persian color label
- Subtle hover interaction
- Navigation to the correct filtered collection

## SECTION 9: Shop the Look

Title:

"استایلت رو بساز"

Create an editorial fashion section featuring stylish outfit inspiration.

Show:
- استایل روزمره
- استایل دخترونه
- استایل مجلسی

Use engaging lifestyle photography, asymmetric composition, and accessible navigation to featured products.

Make the layout feel like a fashion magazine, not a generic card grid.

## SECTION 10: Benefits

Create a clean horizontal strip with three benefits.

Example demo messages:
- ارسال سریع
- بازگشت آسان
- قیمت‌های دوست‌داشتنی

Use Lucide icons.

Treat delivery/return promises as configurable demo content until real store policies are provided.

## SECTION 11: Footer

Create a beautiful, modern footer.

Include:
- Brand logo and short description
- Quick links
- Customer service
- About us
- Newsletter UI
- Social icons
- Copyright

Do not invent verified contact details or social media accounts.

---

# 6. ALL REQUIRED PAGES

Build the complete frontend, not just the homepage.

Required routes:

`/` — Homepage

`/shop` — Product catalog

`/shop/[slug]` — Product detail

`/category/[slug]` — Category listing

`/wishlist` — Wishlist

`/cart` — Shopping cart

`/checkout` — Demonstrational checkout UI

`/about` — About the brand

Also build:
- Custom 404 page
- Search results state/page
- Loading states
- Empty states
- Error states where appropriate

## PRODUCT CATALOG

Include:
- Product grid
- Category filters
- Price filters
- Color filters
- Material filters
- Sorting
- Search
- Active filter chips
- Clear filters button
- Mobile filter drawer
- Product count
- Wishlist
- Quick add-to-cart

Filtering and sorting must actually work.

Where practical, keep filter/search state synchronized with URL search parameters.

## PRODUCT DETAIL

Build a premium product-detail layout.

Include:
- Large image gallery
- Multiple images
- Mobile swipe support
- Zoom interaction
- Product name
- Price
- Available colors
- Stock status
- Materials/details
- Quantity selector
- Add-to-cart
- Wishlist
- Delivery information
- Return information
- Related products
- Sticky mobile add-to-cart action

Use realistic, well-designed states for unavailable variations.

## CART

Implement:
- Cart drawer
- Dedicated cart page
- Item management
- Quantity changes
- Remove item
- Dynamic subtotal
- Correct price calculations
- Empty-cart state

## WISHLIST

Implement:
- Add/remove products
- Persist state locally
- Wishlist page
- Empty state
- Add wishlist item to cart

## CHECKOUT

Build a polished mock checkout experience.

Do not implement or pretend to implement real payment processing.

Clearly distinguish the demonstrational checkout from a live payment flow.

---

# 7. MICROINTERACTIONS AND ANIMATIONS

Make the experience modern and delightful.

Use Motion for React for:
- Subtle section reveals
- Gentle hover transitions
- Cart drawer entrance/exit
- Wishlist feedback
- Search overlay transitions
- Filter drawer transitions
- Product quick-view transitions
- Product image transitions
- Small staggered entrances where appropriate

Suggested timing:
- Small interactions: 150–250ms
- Drawers/dialogs: 200–350ms
- Section reveals: 300–500ms

Favor opacity and transforms.

Use easing that feels smooth and elegant.

Respect `prefers-reduced-motion`.

Avoid:
- Excessive parallax
- Continuous decorative animations
- Slow navigation
- Distracting movement
- Heavy animation libraries for trivial effects

Animations should enhance usability, never harm performance.

---

# 8. PERSIAN AND RTL — CRITICAL

The entire website must be designed RTL-first.

Use:

`<html lang="fa" dir="rtl">`

Requirements:
- Full Persian interface
- Correct RTL layout
- Correct shadcn/ui RTL setup
- DirectionProvider where applicable
- Proper drawer directions
- Correct icon orientation
- Correct carousel behavior
- Proper mixed-direction text rendering
- Persian-friendly typography
- Natural Persian microcopy
- Prices displayed in تومان
- Consistent currency formatting
- Proper punctuation
- Correct text truncation
- Correct responsive alignment

Use `Intl.NumberFormat` for monetary values.

The website should feel originally designed in Persian, not translated from an English template.

---

# 9. MOCK PRODUCT DATABASE

Create at least 24 realistic handbag products.

Categories:
- کیف دوشی
- کیف دستی
- مینی‌بگ
- کیف مجلسی
- کیف روزمره
- کوله‌پشتی

Each product must have:
- ID
- Slug
- Persian title
- Description
- Price
- Optional original price
- Category
- Colors
- Material
- Availability
- Multiple product images
- New/trending flags

Use realistic demo prices in Iranian تومان.

Keep the data in a clean, typed structure, separate from UI components.

## IMAGE QUALITY

Images are extremely important.

Use attractive, visually coherent fashion/product photography.

Prefer:
- Soft studio lighting
- Cream and pastel backgrounds
- Clean handbag photography
- Fashion editorial compositions
- Lifestyle shots where appropriate
- Consistent image ratios

Use locally stored, appropriately licensed assets when available.

If suitable assets are unavailable, use clearly documented placeholders and make the asset replacement process straightforward.

Never use broken image links, watermarked assets, or copyrighted brand photographs without permission.

Avoid using the same image repeatedly for unrelated products.

Optimize images using Next.js image handling.

---

# 10. FUNCTIONALITY

Implement fully working frontend behavior:

- Product navigation
- Product search
- Category filtering
- Color filtering
- Price filtering
- Sorting
- Cart management
- Wishlist management
- Product variant selection
- Quantity updates
- Interactive galleries
- Quick view
- Toast notifications
- Newsletter form validation
- Mobile navigation
- Responsive filtering

Persist cart and wishlist data in local storage.

Prevent hydration mismatches when restoring client-side state.

Structure the application so a real backend and APIs can be integrated later.

No decorative buttons that do nothing.

---

# 11. RESPONSIVE DESIGN

Mobile-first design is mandatory.

Test these viewport widths:
- 360px
- 390px
- 768px
- 1024px
- 1440px

The mobile experience should be exceptionally polished.

Requirements:
- Compact navigation
- Beautiful responsive hero
- Swipe-friendly categories
- Two-column product listing where usable
- Easy filtering
- Accessible cart and wishlist
- Sticky mobile add-to-cart
- Readable pricing
- Proper touch targets
- No horizontal overflow
- Consistent spacing

Do not simply shrink the desktop interface.

Design intentionally for each breakpoint.

---

# 12. PERFORMANCE AND ACCESSIBILITY

Ensure:
- Semantic HTML
- Accessible navigation
- Keyboard support
- Visible focus states
- Accessible dialogs
- Proper button labels
- Good contrast
- Reduced-motion support
- Image optimization
- Lazy loading where useful
- Font optimization
- No unnecessary client-side rendering
- No major layout shifts
- Proper loading/error states
- SEO metadata
- Clean TypeScript
- No console errors
- No hydration warnings

Avoid unnecessary external requests during normal rendering.

---

# 13. CODE ARCHITECTURE

Create reusable components such as:

- Header
- AnnouncementBar
- Navigation
- MobileMenu
- HeroSection
- CategoryCard
- ProductCard
- ProductGrid
- ProductGallery
- ProductFilters
- ColorSwatch
- CartDrawer
- SearchOverlay
- QuickViewDialog
- EditorialBanner
- SectionHeading
- Newsletter
- Footer

Separate:
- Components
- Types
- Data
- Utilities
- State
- Design tokens
- Shared layout

Keep components maintainable, readable, and reusable.

Create a `DESIGN.md` file documenting:
- Colors
- Typography
- Spacing
- Components
- Responsive rules
- Animation principles

---

# 14. DEVELOPMENT PROCESS

Work autonomously and complete the implementation.

First:
1. Inspect the existing repository.
2. Identify the existing framework, dependencies, and project structure.
3. Preserve useful existing code.
4. Create a clean implementation plan.

Then:
5. Establish design tokens, typography, and shared layout.
6. Build the header, hero, and product cards with exceptional visual quality.
7. Complete the homepage following the attached visual reference.
8. Implement all shopping pages.
9. Implement functional interactions and mock data.
10. Refine the responsive layouts.
11. Polish animations and microinteractions.
12. Perform accessibility and performance improvements.
13. Run lint, type checks, and production build.
14. Fix all identified errors.

If browser automation or screenshot inspection is available:
- Run the app.
- Inspect the rendered result.
- Compare the homepage with the attached reference.
- Inspect desktop and mobile.
- Identify visual inconsistencies.
- Fix them.
- Repeat until the design is cohesive and polished.

Do not stop after planning.

Do not merely generate disconnected components.

Do not leave the application as a static visual mockup.

Implement a working, integrated frontend.

---

# 15. FINAL VISUAL POLISH — VERY IMPORTANT

Before completion, perform a dedicated visual design review.

Evaluate:
- Is the header elegant and proportionate?
- Is the hero visually striking?
- Do product photographs look coherent?
- Are the pastel colors balanced?
- Is there enough whitespace?
- Is Persian typography polished?
- Are card proportions consistent?
- Are hover effects refined?
- Are sections visually distinct without feeling disconnected?
- Does the site look professional on mobile?
- Does the shopping flow feel effortless?
- Does the site avoid generic AI-generated aesthetics?

Improve the UI wherever necessary.

Pay special attention to:
- Hero imagery and composition
- Product card design
- Visual rhythm between sections
- Mobile layouts
- Button styling
- Microinteractions
- Image cropping
- Typography hierarchy

The attached visual reference is a strong starting point, but the implemented website should be more refined, more usable, and more professional.

---

# 16. DEFINITION OF DONE

The task is complete only when:

1. The homepage closely follows the selected visual direction.
2. All required routes render correctly.
3. The store is fully RTL and Persian.
4. Product filters and search work.
5. Cart and wishlist work.
6. The interface is responsive.
7. Animations are smooth and restrained.
8. Accessibility basics are implemented.
9. No broken images or dead buttons remain.
10. Type checking and production build pass.
11. The frontend is ready for future backend integration.
12. Remaining limitations and placeholder data are clearly documented.

At the end, summarize:
- Files created or modified
- Features implemented
- How to run the project
- Checks performed
- Remaining limitations

## FINAL OBJECTIVE

Build an exceptional, visually memorable Persian women's handbag e-commerce experience.

It should feel like a modern, fashionable, pastel-themed boutique with excellent usability and elegant attention to detail.

**Prioritize beautiful visual design, realistic product presentation, mobile shopping UX, functional interactions, and clean frontend engineering.**

Make it look like a real professionally designed fashion brand, not a generic template.

**Now implement the website.**
