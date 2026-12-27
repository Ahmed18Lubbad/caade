# Hosting cache headers

The project is built with `output: 'export'`, so the generated `out/` directory can be served by any static web server. Cache headers must be configured by the server or CDN that hosts `out/`.

Use these policies after deployment:

```text
# Hashed Next.js bundles and responsive images
/_next/static/*
/media/site/responsive__*
Cache-Control: public, max-age=31536000, immutable

# Media and fonts whose filenames may be replaced
/media/*
/fonts/*
Cache-Control: public, max-age=86400, stale-while-revalidate=604800

# HTML documents
/*.html
/*/
Cache-Control: public, max-age=0, must-revalidate
```

Do not apply `immutable` to an image or font URL that can be overwritten without changing its filename. Change the URL or use a version query parameter when replacing such a file.

## Nginx example

```nginx
location ~* ^/_next/static/|/media/site/responsive__ {
  add_header Cache-Control "public, max-age=31536000, immutable";
}

location ~* ^/(media|fonts)/ {
  add_header Cache-Control "public, max-age=86400, stale-while-revalidate=604800";
}

location ~* \.html$ {
  add_header Cache-Control "public, max-age=0, must-revalidate";
}
```

Adapt the syntax for the selected hosting provider. Keep the generated `out/` directory as the document root.
