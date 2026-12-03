# DeadParallax

Ultra-lightweight, dependency-free parallax for images and CSS backgrounds, configured entirely with HTML attributes.

[Website](https://deadparallax.vercel.app/) | [Documentation](https://deadparallax.vercel.app/docs/) |
[Playground](https://deadparallax.vercel.app/#playground) | [Download](https://deadparallax.vercel.app/deadparallax.min.js)

DeadParallax adds scroll-driven parallax to your pages without a single line of JavaScript on your side. Include one
small file (under 5 KB, about 2 KB gzipped), add a class to an image or to an element with a background image, and it
starts moving as the page scrolls.

## Features

- **No JavaScript to write.** No import, no constructor, no `init()` call, nothing added to `window`.
- **Images and backgrounds.** Works on `<img>` elements and on any element with a CSS `background-image`. Content
  inside a background element never moves.
- **Vertical or horizontal.** Both driven by normal vertical scrolling.
- **Smooth on every screen.** Optional delay and easing behave the same at 60, 120 or 144 Hz.
- **Quiet by design.** One shared animation loop that stops completely while nothing moves, and only elements near the
  viewport are updated.
- **Accessible.** Respects `prefers-reduced-motion`: when it is set, nothing moves.
- **Safe.** If the browser lacks a required API, the page simply stays static.

## Getting started

1. Download [`deadparallax.min.js`](https://deadparallax.vercel.app/deadparallax.min.js) and put it with your other
   static files.
2. Load it with a normal script tag:

   ```html
   <script
     src="/js/deadparallax.min.js"
     defer
   ></script>
   ```

3. Add the `deadparallax` class to an image inside a container that clips it:

   ```html
   <div style="overflow: hidden; height: 60vh">
     <img
       src="/images/city.webp"
       class="deadparallax"
       style="display: block; width: 100%; height: 100%; object-fit: cover"
     />
   </div>
   ```

That is the whole setup. The image is slightly enlarged and moves inside its container as you scroll, so the container
needs `overflow: hidden` and a size.

### Background images

Any element that is not an `<img>` is treated as a background target. Its `background-image` moves on a layer behind the
element's content:

```html
<section
  class="hero deadparallax"
  data-dp-orientation="horizontal"
  style="background-image: url('/images/background.webp'); background-size: cover; min-height: 70vh"
>
  <h1>Text and buttons here stay in place</h1>
</section>
```

## Options

Every option is an optional `data-*` attribute on the element:

| Attribute             | Values                                                 | Default    | What it does                                                |
| --------------------- | ------------------------------------------------------ | ---------- | ----------------------------------------------------------- |
| `data-dp-orientation` | `vertical`, `horizontal`                               | `vertical` | Direction in which the image moves.                         |
| `data-dp-scale`       | number greater than 1, up to 3                         | `1.4`      | How much the image is enlarged; sets the range of movement. |
| `data-dp-delay`       | seconds, from 0 to 2                                   | `0`        | How long the image takes to catch up with the scroll.       |
| `data-dp-easing`      | `linear`, `ease`, `ease-in`, `ease-out`, `ease-in-out` | `ease-out` | Curve used while catching up (when a delay is set).         |

```html
<img
  src="/images/city.webp"
  class="deadparallax"
  data-dp-orientation="vertical"
  data-dp-scale="1.25"
  data-dp-delay="0.15"
  data-dp-easing="ease-out"
/>
```

Numbers are written without units (`0.2`, not `0.2s`). Invalid values fall back to the default, and values above the
maximum are capped; either way the page keeps working and the browser console shows a warning with the accepted values,
once per element and value. Attributes can be changed at any time and the new values apply immediately.

Good to know: elements are collected once, when the library starts. Elements added to the page later (for example by a
client-side router) are not picked up.

## Browser support

Current versions of Chrome, Edge, Firefox and Safari (14 and later), on desktop and mobile. Internet Explorer is not
supported.

## Documentation

The [documentation](https://deadparallax.vercel.app/docs/) covers everything else: recommended container CSS,
responsive backgrounds, multiple elements on one page, performance tips, accessibility and troubleshooting. The
[playground](https://deadparallax.vercel.app/#playground) lets you try every option live and copy the resulting markup.

## License

[MIT](LICENSE) © 2026 [Kevin Ramirez](https://github.com/kevinbism)
