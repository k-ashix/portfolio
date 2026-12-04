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
The section immediately below the Hero ("The Person Behind The Work") presenting Ashish Kumar's media frame, core philosophy statement, and Contributions strip.
_Avoid_: Bio, story, intro section

**Engineering**:
The full-height section immediately below About ("From Idea to Engineering") with an embedded TitleBand and a stage matching About's width and height.
_Avoid_: Process section, work intro

**TitleBand**:
A full-width surface strip displaying a centered, scroll-revealed section heading above a section's main stage.
_Avoid_: Title strip, heading banner, section header

**Footer**:
The main closing footer band at the bottom of the page, displaying the interactive project slots, monogram, copyright, and back-to-top control.
_Avoid_: FooterReveal, bottom bar, showcase strip

**PostFooter**:
The hidden-by-default `ASHIX` wordmark plate revealed only after deliberate downward overscroll at the bottom of the page, auto-hiding after idle, upward scroll, or window blur.
_Avoid_: Footer, sub-footer, endcap

**PointerInk**:
The pointer-driven monochrome organic ink-blob reveal over the `PostFooter` wordmark.
_Avoid_: Ink mask, cursor spotlight, hover fill
