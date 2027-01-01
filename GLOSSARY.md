# Portfolio

Personal portfolio application presenting Ashish Kumar's work, identity, and interactive visual themes.

## Language

**Shade**:
A visual color mode for the site (`"dark"` or `"light"`).
_Avoid_: Mode, skin, palette

**Theme**:
The active Shade together with its persisted user selection and document-level color-scheme state.
_Avoid_: Styling, appearance

**Hero**:
The full-viewport opening stage featuring the 3-layer masked display title, foreground portrait, and Shade switcher.
_Avoid_: Banner, header, splash

**Navbar**:
The fixed, hairline-grid site navigation bar that auto-hides on downward scroll and reveals on upward scroll or focus.
_Avoid_: Header, topbar, navigation bar

**About**:
The section immediately below the Hero ("Person Behind The Work") presenting Ashish Kumar's media frame, core philosophy statement, and Contributions strip.
_Avoid_: Bio, story, intro section

**AboutPage**:
The dedicated `/about` route framed in a `DraftingFrame` presenting Ashish Kumar's profile header, live activity, capabilities, working principles, education, experience, selected projects, and colophon.
_Avoid_: Bio page, profile page, CV route

**ComponentPage**:
The dedicated `/component` route framed in a `DraftingFrame` presenting interactive UI and 3D component showcases.
_Avoid_: Components page, UI gallery route

**RegistryComponent**:
A publishable, standalone interactive component housed under `registry/<slug>/` (with optional static assets under `public/registry/<slug>/`), physically separated from the Portfolio's own site components under `app/components/` and showcased via `ComponentPage`.
_Avoid_: Portfolio component, widget, vendor component

**DraftingFrame**:
The shared centered blueprint rail frame, horizontal rule bands, hatched dividers, light-mode paper grain, and aligned Shade toggle shared by `AboutPage` and `ComponentPage`.
_Avoid_: About layout, page shell, grid wrapper

**ContributionsStrip**:
The 8-slot hairline grid inside `About` displaying active projects (`Edu Babu`, `Blend X`, `Be Note`, `Open-Source`), three intentionally blank upcoming slots that briefly reveal `"Soon"` on interaction, and the self-referencing `Portfolio` slot.
_Avoid_: Project bar, logo wall, tech strip

**Engineering**:
The full-height section immediately below About ("From Idea to Engineering") with an embedded TitleBand and a stage matching About's width and height, serving as the base Sheet for stacked engineering work.
_Avoid_: Process section, work intro

**SphereShowcase**:
The scroll-driven 3D immersion section positioned immediately after `Engineering` and before `Footer`, presenting the headset-to-sphere gallery and closing statement reveal.
_Avoid_: VR section, 3D gallery, sphere intro

**Element**:
An individual visual work or frame orbiting on the `SphereShowcase` sphere.
_Avoid_: Slide, panel

**SheetStack**:
A reusable scroll-driven container that pins and stacks full-viewport Sheets on top of one another on desktop while falling back to vertical flow on narrow viewports.
_Avoid_: ScrollStack, CardDeck, StickyList

**Sheet**:
A single full-viewport layer inside a SheetStack, dimmed and scaled back smoothly as subsequent Sheets stack above it.
_Avoid_: Slide, panel, card

**CoverSheet**:
A full-viewport, click-driven lateral Sheet that slides in from the opposite edge of its trigger to present a deep-dive scrollytelling view, supporting deliberate top and bottom overscroll transitions.
_Avoid_: Drawer, modal, readme sheet, side panel

**TitleBand**:
A full-width surface strip displaying a centered, scroll-revealed section heading above a section's main stage.
_Avoid_: Title strip, heading banner, section header

**Footer**:
The main closing footer band at the bottom of the page, displaying the interactive project slots, direct contact CTA, `Explore` and `Connect` link columns, copyright, optional back-to-home link, and back-to-top control.
_Avoid_: FooterReveal, bottom bar, showcase strip

**CurvedWipeFill**:
The transparent, hairline-outlined button treatment whose accent fill sweeps across with a curved edge on hover or keyboard focus, shared by `SphereShowcase`, `About`, and `Footer`.
_Avoid_: Button wipe, hover fill, pill animation

**PostFooter**:
The hidden-by-default `ASHIX` wordmark plate revealed only after deliberate downward overscroll at the bottom of the page, auto-hiding after idle, upward scroll, or window blur.
_Avoid_: Footer, sub-footer, endcap

**PointerInk**:
The pointer-driven monochrome organic ink-blob reveal over the `PostFooter` wordmark.
_Avoid_: Ink mask, cursor spotlight, hover fill

**LiquidText**:
Scroll-driven focus-pull text reveal that parses `*...*` into editorial serif italics and settles once revealed per `CoverSheet` session.
_Avoid_: BlurText, GooeyText, ScrollText

**MediaFrame**:
The sharp-cornered (`0px` radius) media container used across `About`, `Engineering`, and `CoverSheet`.
_Avoid_: ImageBox, PhotoFrame

**MediaSeam**:
The scroll-linked unfold reveal inside `MediaFrame` that tilts and scales media (`scale(0.8) rotateX(40deg)` → `scale(1) rotateX(0deg)` over `420px` of scroll) as it enters view, currently scoped to `CoverSheet` and story chapters ("Read More").
_Avoid_: Loader, CurtainReveal, WipeEffect

**HoverField**:
The background hairline grid and cursor-reactive dot field layered above the paper texture in `Hero` and `SphereShowcase`.
_Avoid_: DotGrid, ParticleBackground, GridOverlay
