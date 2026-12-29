# AI consulting website

Demo website in English and German. Plain HTML, CSS and JavaScript, no build step.
The 3D parts need a web server, for example `python3 -m http.server`. GitHub Pages works as it is.

* `index.html`, `about.html`, `services.html`, `packages.html`, `news.html`, `contact.html`
* `impressum.html` and `datenschutz.html`: legal drafts, not checked by a professional
* `site.js`: language, menu and all small demos. Put the real booking link in `BOOKING_LINK` on the first lines
* `scene.js`: the moving picture at the top of each page, and the journey on the home page
* `company.js`: the small firm in three sizes, on Home and Packages. All sizes and places sit in `PLANS` on the first lines
* `house.js`: the cut open office on Services. Each room shows one service and has a link in the page. The order of the rooms sits in `PLANS`
* `model.js`: the drawing box for both: faces, fine lines, furniture shapes and people
* `threads.js`: the fine threads. Each page has its own shape
* `core.js`: the AI cube, its glow, and the hand made of lines
* `blocks.js`: the 3D blocks on Services and Packages
* `note.js`: sorts a typed note into a draft offer. Fixed rules and example prices sit on the first lines
* `portrait.js`: the dot pictures on About and News. Each founder has a `photo` frame. Add `data-photo="photo.jpg"` to it to use a real picture
* `hours.js`: the lost time calculator on Home. Weeks and hours a day sit on the first lines
* `drawer.js` and `spring.js`: the booking panel and the spring that moves it
* `studio.js`: light, colours, scroll steps and speed check shared by the 3D parts
* `dots.js`: the dots on the home page that rebuild themselves while scrolling
* `lib/` and `fonts/`: three.js (MIT), the shape of the hand (MIT, WebXR Input Profiles by Amazon) and Instrument Sans (OFL), stored here so nothing loads from other servers
* `social.png`: preview image for shared links

English text sits in the HTML. The German text sits next to it in `data-de`. Change both.
Add `#de` to any address to open the German version.
Buttons, choices and motion follow the public `apple-design` skill by Emil Kowalski (github.com/emilkowalski/skills).
All colours sit at the top of `style.css`: pine green (`--main`), yamabuki gold (`--accent`), dark gold for words (`--note`), sumi ink and paper tones. The 3D parts and the dots read them from there. Only the tab icon and `social.png` need a separate change.
Every missing fact is in `[SQUARE BRACKETS]`.
Each page has a `noindex` tag, so search engines should leave the demo out. Remove it at launch.
Every page adds a version to its own files, for example `style.css?v=1a2b3c4d`. After you change a file, change that value in all pages. Otherwise phones may mix old and new files.
Without 3D, or when a visitor asks for less motion, simpler versions appear.
