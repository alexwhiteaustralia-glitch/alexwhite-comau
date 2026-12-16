# SEO record of the old Squarespace site

Captured 16 December 2026, before alexwhite.com.au moved from Squarespace to Vercel.

## What the old site had

- Home page title: "Alex White"
- Meta description: "Alex White & Raven's Nest Retreat Space - Venus Bay, Victoria, Australia"
- Share image (og:image): yurtroofred.jpg, 1500x2000
- Canonical: https://alexwhite.com.au
- No structured data (JSON-LD), no Google site verification tags, no H1 on the home page
- Guest page title: "Guest Page — Alex White - Alex White & Raven's Nest Retreat Space - Venus Bay, Victoria, Australia" (no description)

## Old URLs (26 in the Squarespace sitemap) and where they now go

| Old URL | New destination |
| --- | --- |
| /home, /home-1 | / |
| /consulting | /#business |
| /personal-coaching | /#personal |
| /about-alex, /about-alex-old | /#about |
| /contact-booking, /contact-bookings | /#contact |
| /retreat-centre, /venus-bay-bnb, /rates, /invite | /#venus-bay |
| /nature-connection, -1, -2 | /#venus-bay |
| /bathing, /bathing-1, /bathing-1-1, /bathing-1-1-1 | /#venus-bay |
| /catering-food-dining, -1 | /#venus-bay |
| /doing-nothing | /#venus-bay |
| /body-landscape, /nlm | /#personal |
| /shop | / |
| /guest | /guide (temporary redirect) |
| /guide | New page: links to the Raven's Nest operation manual (Google Doc). Not indexed by search engines. |

All redirects are permanent (308) and live in vercel.json.

## What the new site adds

- Descriptive title and meta description
- Canonical URL, Open Graph and Twitter card tags, 1200x630 share image (public/og.jpg)
- JSON-LD ProfessionalService with contact details and Instagram
- Apple touch icon, robots.txt and sitemap.xml
- A real H1 on the home page

## To do after the DNS switch

- Add the site to Google Search Console (domain property) and submit https://alexwhite.com.au/sitemap.xml
- Update links on Instagram (@alexwhite.com.au, @ravensnest.space), Google Business Profile and any directories
- Download images from the Squarespace asset library before cancelling Squarespace
