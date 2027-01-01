# Deus Ex Intelligentia

An organization website and Markdown journal built with the Next.js App Router.

| URL | Page |
| --- | --- |
| `/` | Homepage with an introduction, mission statement, Fit section, numbered rules, and recent essays |
| `/essay/` | Journal index with topic filters |
| `/essay/<slug>/` | Individual essay |
| `/authors/` | Author directory |
| `/author/<id>/` | Author profile and essays |
| `/meetings/` | Past meetings, newest first |
| `/meetings/<slug>/` | Meeting notes and photos |

## Run locally

Requires Node.js 20.9 or later.
Set up the R2 variables below before running the development server.

```sh
npm ci
npm run dev
```

Visit [localhost:3000](http://localhost:3000). `npm run build` generates the static site in `out/`. Serve that directory with any static host that supports directory indexes, and use `out/404.html` as the custom error page.

## Read essays, author profiles, and images from Cloudflare R2

Use a Cloudflare R2 **Object Read only** API token scoped to the bucket. For a local production build, put the following values in `.env.local` at the project root. For deployment, set the same variables in the build environment and store the key pair as build secrets.

```dotenv
R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
R2_BUCKET=your-bucket-name
R2_ACCESS_KEY_ID=your-access-key-id
R2_SECRET_ACCESS_KEY=your-secret-access-key
R2_ESSAYS_PREFIX=essays/
R2_IMAGES_PREFIX=assets/images/essays/
```

The two prefixes are optional and default to the values shown. The site uses Markdown files directly under the R2 essays prefix for the essay index, article pages, homepage, and author pages. Keep the existing YAML front matter and lowercase filenames.

The build copies PNG, JPEG, GIF, WebP, AVIF, APNG, BMP, and ICO images under the image prefix into `out/` using their full object keys. For example, an image with the key `assets/images/essays/essay-on-tjy/figure-01.jpg` is served at `/assets/images/essays/essay-on-tjy/figure-01.jpg`.

```md
![](/assets/images/essays/essay-on-tjy/figure-01.jpg "그림 1.")
```

Keep Public Development URL disabled. Restart `npm run dev` to pick up Markdown, author profile, and image changes in R2. Run `npm run build` and deploy `out/` to publish the changes. To preview the exported site locally, run `python3 -m http.server 8080 --directory out` after building and visit [localhost:8080](http://localhost:8080).

### Link preview images

Upload the default preview image to `assets/images/defualt_og.png` in R2. For an individual essay or meeting, add `ogImage: /assets/images/meetings/2026-12-25/group.jpg` to the Markdown front matter, using an image under one of the configured image prefixes. An absolute HTTPS image URL also works. Set `SITE_URL` to your public origin (for example, `https://example.com`) if you want to use it instead of Vercel’s production URL for preview images.

## Add or edit an essay

Upload a `.md` file directly under the essays prefix in R2. The lowercase, hyphen-separated filename is the URL slug. For example, `essays/a-new-question.md` becomes `/essay/a-new-question/` after the next build.

```md
---
title: A new question
excerpt: A short description for the journal and the article header.
topic: Research
date: 2026-12-24
authors:
  - deus-ex-intelligentia
---

Start the essay here. Use second-level headings for sections.
```

The `authors` list is optional. The journal sorts newest first and derives its filters from the `topic` values.

### Preview a local draft

While `npm run dev` is running, create `content/drafts_essay/` if needed and put a draft such as `content/drafts_essay/my-draft.md` there with the same front matter shown above. Open `/essay/my-draft/` and refresh after editing. Local drafts appear in the development essay list and take precedence when the same filename exists in R2.

The drafts folder is Git-ignored and production builds read essays exclusively from R2. When a draft is ready, upload it to `essays/` in R2, move your local copy out of `content/drafts_essay/`, and rebuild to publish.

### Images, captions, and galleries

Save images under `public/` and leave `public` out of their URLs. Put the alt text in square brackets and the optional visible caption in quotes after the URL. Put each gallery image on its own line with no blank lines or body text between them. Galleries fit up to three columns and wrap on narrower screens.

```md
![A view of the entrance](/articles/my-essay/entrance.jpg "1. The entrance")
![A view from inside](/articles/my-essay/interior.jpg "2. The interior")
![A view of the courtyard](/articles/my-essay/courtyard.jpg "3. The courtyard")
```

Add `{width=400}` immediately after an image to set its display width in pixels. The image shrinks to fit its column on narrow screens and keeps its aspect ratio. Each image in a gallery can have its own width.

```md
![A view of the entrance](/articles/my-essay/entrance.jpg "1. The entrance"){width=400}
```

### Color text in an essay

Use `[text]{color=red}` with `red`, `blue`, or `green`. Place spans directly next to each other to color individual letters without adding spaces:

```md
[경]{color=red}[제]{color=blue}[학]{color=green}
```

Named colors adapt to light and dark mode. Use a three- or six-digit hex code, such as `[경]{color=#a32332}`, for a fixed color in both themes. Use backticks to show the syntax as inline code.

### Equations, languages, and footnotes

Save the file as UTF-8. You can mix Korean, English, and Chinese in one essay. Use `$...$` for inline TeX and put `$$` on its own lines around a display equation. Write a footnote reference as `[^label]` and define it as `[^label]: ...`. The superscript number opens the note, and the return arrow jumps back to the reference.

```md
한국어, English, and 中文 in one paragraph with $x^2 + y^2 = r^2$.[^equation]

$$
\sum_{n=1}^{N} n = \frac{N(N+1)}{2}
$$

[^equation]: A longer note can go here.
```

### Add an author profile

Add an entry to `metadata/authors.json` in R2. The key is the lowercase, hyphen-separated author ID. Upload the profile picture under `assets/images/authors/` in R2 and use its URL path as `picture`.

```json
{
  "author-id": {
    "name": "Author Name",
    "picture": "/assets/images/authors/author-id.jpg",
    "description": "A short introduction shown next to the profile picture.",
    "bio": [
      "MSc student in Finance",
      "Research interests in financial markets",
      "관심 분야: 금융시장과 인공지능"
    ]
  }
}
```

List `author-id` under `authors` in each essay’s front matter. Coauthors can each have an entry. An existing byline entered as a plain name still displays as text. If `picture` is omitted or the configured image is missing, the avatar displays `^_^` in a white circle.

Each string in `bio` becomes one bullet above **Essays** on the author’s profile. The Bio section is optional and appears when the list has at least one entry.

Edit the introduction, mission statement, Fit bullets, and rules in `src/lib/organization.ts`. Each quoted entry in `fit` renders as one bullet, in the order listed.

## Add a past meeting

Upload one UTF-8 Markdown file per meeting directly under `meetings/` in R2. The filename sets the URL. For example, `meetings/2026-12-25.md` appears at `/meetings/2026-12-25/`.

```md
---
title: December discussion
date: 2026-12-25
excerpt: Notes from our December research discussion.
participants:
  - yjkang
  - jmeun
---

## Discussion

Write the meeting notes here.

![Attendees at the meeting](/assets/images/meetings/2026-12-25/group.jpg "December discussion"){width=400}
```

Photos are optional. Upload them to their matching keys under `assets/images/meetings/` and include them in the Markdown where they belong. Existing JSON files still work. If a Markdown and JSON file share a filename stem, the Markdown file takes precedence and the URL stays the same. The site lists meetings dated today or earlier in Seoul time. Restart the dev server to preview newly uploaded content and redeploy to publish it.

`participants` is optional. Use the author IDs (the keys in `metadata/authors.json`) in the order you want them displayed. In a legacy meeting JSON file, use an array such as `"participants": ["yjkang", "jmeun"]`.

### Preview a meeting draft

Place a Markdown file such as `content/drafts_meeting/2026-12-25.md` in the project while `npm run dev` is running. Open `/meetings/2026-12-25/` and refresh after editing. A local draft takes precedence over an R2 meeting with the same URL, and future-dated drafts can be previewed. The folder is Git-ignored and excluded from production builds.

To add an **Agenda** callout, start a blockquote with `[!AGENDA]` on its own line:

```md
> [!AGENDA]
>
> - Review the previous meeting notes.
> - Discuss next steps.
```
