# FocusChrist: Fired Enamel functional color standard

Color is a stable signal of what happens when a person activates a pill. Use the shared stylesheet, not the position, caption, width, or colors of neighboring pills. Repeated functions intentionally repeat their color. Keep the approved Fired Enamel gradients, lettering, outline, curvature, and layout.

| Role in shared CSS | Color | What the visitor gets |
| --- | --- | --- |
| `reading` | Sapphire blue | Official source, scripture, reference, citation, or external reading guide. |
| `study` | Emerald green | A FocusChrist study, internal educational content, or devotional exploration. |
| `ask` | Turquoise | Ask, inquiry, search, exploration controls, retry, or interactive assistance. |
| `view` | Deep blue, antique-gold lettering | Open, browse, or retrieve artwork or an image in the artwork experience. |
| `progress` | Luminous antique gold | The primary next step in the current lesson or opening progression, not just a visually prominent link. |
| `close` | Transparent with antique-gold outline | Dismiss or exit the active surface. Icon-only X and other non-pill controls retain their existing designs. |

## Precedence

1. A true dismissal uses `close`; a retry next to it does not.
2. An explicitly designated primary progression in the current flow uses `progress`, even if its destination is a study chapter. A study recommendation outside that flow is not progression.
3. Actual artwork viewing uses `view`. Questions or interactive discovery use `ask`, even when they include artwork or scripture in their context.
4. A source, reference, scripture reader or official guide uses `reading`. The fact that its caption starts with “Study” does not make it an internal study. A same-site devotional article uses `study`, even if captioned “Read.”
5. The registered behavior beats appearance-only classes for prominence. Shared selectors recognize established roles and destinations. For a new or ambiguous action declare its role with `data-fc-pill-role` on its native link or button; do not make a page-local color override. A true dismissal always stays a dismissal. Existing unmarked study pills keep emerald as the default.

## Authoring and verification

Use the shared `focuschrist-pills.css` through `site-system.css` or the existing standalone include; new controls inherit the registry. Verify what the control actually does, its intended destination or dialog, computed color, adjacent same-role controls, focus and existing layout on desktop and phone. The home artwork reference starts with sapphire for the official guide, emerald for the FocusChrist Living Christ study, then turquoise Ask, deep blue View, gold Continue only when the lesson provides a progression step, and transparent Close. A dialog with three scripture passages uses sapphire three times. No template should alternate colors to make the controls look different.
