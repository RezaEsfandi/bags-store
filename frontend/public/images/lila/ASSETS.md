# LILA asset provenance

All 28 source photographs were created for this fictional demo with the built-in `image_gen` tool on 2026-10-28, with `transparent_background: false`. No existing brand photographs or remote image URLs are used. Products, lifestyle scenes and inventory are fictional. Generated image artifacts should be reviewed before any real merchandising.

## Saved assets

All final assets are in `frontend/public/images/lila/`:

- `hero.webp`: campaign hero.
- `look-everyday.webp`, `look-pink.webp`, `look-lilac.webp`: three editorial photographs.
- `rose.webp`, `lilac.webp`, `cocoa.webp`, `ivory.webp`, `noir.webp`, `bow.webp`, `luna.webp`, `denim.webp`, `heart.webp`, `moon.webp`, `cara.webp`, `backpack.webp`, `pearl.webp`, `sand.webp`, `cloud.webp`, `night.webp`, `braid.webp`, `canvas.webp`, `bucket.webp`, `daisy.webp`, `puff.webp`, `city.webp`, `suede.webp`, `bloom.webp`: 24 independent product photographs.
- Each product also has `<slug>-detail.webp`: a center detail crop of its own source photograph, not another camera angle.

WebP assets are at most 900px wide for products/lifestyle and 1536px for the hero. Original PNGs remain in the generation tool's local output directory. `frontend/scripts/prepare-lila-assets.cjs` converts an input mapping of keys to local generated source files, read as JSON from stdin. It uses the Next.js sharp dependency, retains originals, and produces WebP plus detail crops. To replace a product, keep its stable paths or change `images` in `src/lib/lila/catalog.ts`. Real product variant photography should replace the demo colors before sales.

## Product prompt set

Exact common prompt, substituting `{DESIGN}` from this table:

```text
Use case: product-mockup. Asset: original fictional handbag catalog photograph for Persian boutique LILA. One {DESIGN}. Beautiful realistic studio product photo, 4:5 portrait, entire bag and handles visible centered in frame, handbag fills about 78% of frame width, warm cream/pale blush seamless background and floor, subtle soft shadow, soft diffused daylight from left, delicate gold hardware where appropriate, realistic refined textures, coherent premium affordable women's fashion aesthetic. No person, no writing, no text, no labels, no logos, no watermark, no brand references, no collage.
```

| Saved key | DESIGN |
| --- | --- |
| rose | blush pink quilted small chain shoulder bag |
| lilac | soft lilac crescent shoulder bag |
| cocoa | chocolate brown structured everyday leather tote |
| ivory | ivory structured top handle mini tote |
| noir | black pebbled leather classic top handle bag |
| bow | dusty pink bow detail mini bag |
| luna | cream baguette shoulder bag |
| denim | blue denim hobo shoulder bag |
| heart | pink heart flap mini handbag |
| moon | black crescent hobo bag |
| cara | caramel brown double handle leather tote |
| backpack | lavender compact leather backpack |
| pearl | pearl beaded evening clutch with small top handle |
| sand | soft beige slouchy everyday tote |
| cloud | dusty lilac tiny rectangular crossbody mini bag |
| night | black satin evening clutch with gold chain |
| braid | chocolate braided leather shoulder bag |
| canvas | cream canvas backpack with tan leather details |
| bucket | rosy pink soft bucket bag |
| daisy | ivory mini handbag with pearl handle |
| puff | lilac padded rectangular crossbody bag |
| city | black minimalist geometric tote |
| suede | tan suede crescent shoulder bag |
| bloom | pink compact zippered leather backpack |

## Hero prompt

```text
Use case: ads-marketing. Asset type: website fashion campaign hero photograph for LILA, an affordable modern women's handbag boutique. Create a beautiful photorealistic editorial still life: one elegant blush pink pebbled leather top handle handbag with delicate small gold clasp, a flowing ivory silk scarf with pale peach pattern loosely tied to its handle, standing on warm cream travertine blocks, cherry blossom branches and a few pale pink flowers around the sides. Soft natural window lighting, refined pastel blush and cream background, real material texture, delicate shadows, professional premium fashion campaign. Landscape 3:2 composition. Bag centered slightly left and fully visible with breathing room. No words, no typography, no lettering, no logos, no watermarks. This is an original unbranded fictional product.
```

## Lifestyle prompts

```text
look-everyday: Fashion editorial photo of a young adult woman wearing an elegant oversized beige blazer over a white top and blue denim jeans, carrying a beautiful unbranded black small quilted handbag with small gold buckle. Cropped from collarbone to hips, no face visible. Soft natural warm window lighting, cream Parisian style room with subtle plants in background, stylish sophisticated affordable fashion, real fabric textures, 4:5 portrait composition, no text no logos no watermark.

look-pink: Fashion editorial photo of a young adult woman in a soft blush pink knitted cardigan holding a small elegant blush pink leather top-handle handbag close to her chest. Cropped chin to waist, no face visible. Cream wall, soft pink flowers subtly at edge. Soft natural daylight, feminine youthful premium boutique campaign, natural textures, 4:5 portrait composition. No writing no logos no watermark.

look-lilac: Fashion editorial photo of a young adult woman with long brown hair wearing a lavender knitted sweater and cream flowing skirt, carrying a beautiful small lavender crescent shoulder bag. Cropped from collarbone to hips, no face visible, romantic soft natural daylight, cream minimal room with cherry blossom branch, realistic textiles and leather, high fashion campaign, 4:5 portrait composition. No writing no logos no watermark.
```

## Other sources

Vazirmatn is distributed through `@fontsource-variable/vazirmatn` under SIL OFL 1.1; its license ships in that package. UI icons use the installed Lucide library. Source-owned button/dialog primitives follow shadcn/Radix patterns and are customized for RTL and the LILA palette. No external social/contact account is implied.

Implementation references: [shadcn RTL](https://ui.shadcn.com/docs/rtl), [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog), [Motion accessibility](https://motion.dev/docs/react-accessibility), and the installed Next.js 16.4.3 docs. Brand-site reference pages were inspected for inspiration only; no photos/content were copied.
