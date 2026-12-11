import type { ReactNode } from "react";

/**
 * آیکون‌های مفهومی نوار ابزار ادیتور مقاله — الهام‌گرفته از آیکون‌های TipTap/Word.
 * همه با stroke=currentColor کشیده شده‌اند تا در تم روشن/تاریک درست دیده شوند.
 */
const ICONS = {
  bold: <path d="M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7zM7 4v16" />,
  italic: <path d="M10 4h8M6 20h8M14 4l-4 16" />,
  underline: <path d="M6 4v7a6 6 0 0 0 12 0V4M5 21h14" />,
  strike: (
    <>
      <path d="M5 12h14" />
      <path d="M16 6.5A4 4 0 0 0 12 4.5c-3 0-5 1.6-5 3.9 0 2.2 1.7 3.2 5 3.7 3.4.5 5 1.5 5 3.8 0 2.4-2 4.1-5 4.1a5 5 0 0 1-4.4-2.4" />
    </>
  ),
  code: <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />,
  highlight: <path d="M4 21h16M8 17l-3 .9 1-3.4L16.2 4.3a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L9.5 18z" />,
  bulletList: (
    <>
      <circle cx="4.5" cy="6" r="1" />
      <circle cx="4.5" cy="12" r="1" />
      <circle cx="4.5" cy="18" r="1" />
      <path d="M9 6h11M9 12h11M9 18h11" />
    </>
  ),
  orderedList: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <text x="3" y="8" fontSize="6.5" fontWeight="700" fill="currentColor" stroke="none">
        1
      </text>
      <text x="3" y="14" fontSize="6.5" fontWeight="700" fill="currentColor" stroke="none">
        2
      </text>
      <text x="3" y="20" fontSize="6.5" fontWeight="700" fill="currentColor" stroke="none">
        3
      </text>
    </>
  ),
  taskList: (
    <>
      <rect x="3" y="4.5" width="5" height="5" rx="1" />
      <path d="M4.3 7l1 1 1.7-2M11 7h10" />
      <rect x="3" y="14.5" width="5" height="5" rx="1" />
      <path d="M11 17h10" />
    </>
  ),
  quote: <path d="M5 5h5v5c0 4-2 7-5 9M14 5h5v5c0 4-2 7-5 9" />,
  codeBlock: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M9 9l-2.5 3L9 15M15 9l2.5 3L15 15" />
    </>
  ),
  horizontalRule: <path d="M4 12h16M8 7h8M8 17h8" />,
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" />
      <path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M21 16l-5-5-9 9" />
    </>
  ),
  table: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18M3 15h18M9 4v16M15 4v16" />
    </>
  ),
  splitCell: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        opacity={0.2}
        d="M17.15 3c1.01 0 1.52 0 1.94.12a3 3 0 0 1 2.03 2.03c.12.42.12.93.12 1.94c0 .51 0 .77-.06.97a1.5 1.5 0 0 1-1.02 1.02c-.2.06-.46.06-.97.06H4.81c-.51 0-.77 0-.97-.06a1.5 1.5 0 0 1-1.02-1.02c-.06-.2-.06-.46-.06-.97c0-1.01 0-1.52.12-1.94a3 3 0 0 1 2.03-2.03C5.33 3 5.84 3 6.85 3zm2.05 12.1c.5 0 .76 0 .96.06c.5.15.88.53 1.02 1.02c.06.2.06.46.06.97c0 1.01 0 1.52-.12 1.94a3 3 0 0 1-2.03 2.03c-.42.12-.93.12-1.94.12H6.85c-1.01 0-1.52 0-1.94-.12a3 3 0 0 1-2.03-2.03c-.12-.42-.12-.93-.12-1.94c0-.51 0-.77.06-.97a1.5 1.5 0 0 1 1.02-1.02c.2-.06.46-.06.97-.06z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M2.76 13.24v-2.48c0-3.77 0-5.66 1.17-6.83S7 2.76 10.76 2.76h2.48c3.77 0 5.66 0 6.83 1.17s1.17 3.06 1.17 6.83v2.48c0 3.77 0 5.66-1.17 6.83s-3.06 1.17-6.83 1.17h-2.48c-3.77 0-5.66 0-6.83-1.17S2.76 17 2.76 13.24M21 9.14H3m18 5.96H3m9-5.96v5.96"
      />
    </>
  ),
  mergeCells: (
    <>
      <path fill="currentColor"
        stroke="none" opacity={0.2} d="M21.24 9.14v5.96H2.76V9.14z" />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M2.76 13.24v-2.48c0-3.77 0-5.66 1.17-6.83S7 2.76 10.76 2.76h2.48c3.77 0 5.66 0 6.83 1.17s1.17 3.06 1.17 6.83v2.48c0 3.77 0 5.66-1.17 6.83s-3.06 1.17-6.83 1.17h-2.48c-3.77 0-5.66 0-6.83-1.17S2.76 17 2.76 13.24M21 9.14H3m18 5.96H3M12 3v6.14m0 5.96v6.14"
      />
    </>
  ),
  directionLtr: (
    <>
      <path d="M5 19h14" />
      <path d="M17 21l2 -2l-2 -2" />
      <path d="M16 4h-6.5a3.5 3.5 0 0 0 0 7h.5" />
      <path d="M14 15v-11" />
      <path d="M10 15v-11" />
    </>
  ),
  directionRtl: (
    <>
      <path d="M16 4h-6.5a3.5 3.5 0 0 0 0 7h.5" />
      <path d="M14 15v-11" />
      <path d="M10 15v-11" />
      <path d="M5 19h14" />
      <path d="M7 21l-2 -2l2 -2" />
    </>
  ),
  addRowTop: (
    <g fill="currentColor" stroke="none" transform="scale(0.09375)">
      <path d="M208,160H48a16,16,0,0,0-16,16v24a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V176A16,16,0,0,0,208,160Zm0,40H48V176H208v24Zm0-112H48a16,16,0,0,0-16,16v24a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V104A16,16,0,0,0,208,88Zm0,40H48V104H208v24ZM96,40a8,8,0,0,1,8-8h16V16a8,8,0,0,1,16,0V32h16a8,8,0,0,1,0,16H136V64a8,8,0,0,1-16,0V48H104A8,8,0,0,1,96,40Z" />
    </g>
  ),
  addRowBottom: (
    <g fill="currentColor" stroke="none" transform="scale(0.09375)">
      <path d="M208,112H48a16,16,0,0,0-16,16v24a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V128A16,16,0,0,0,208,112Zm0,40H48V128H208v24Zm0-112H48A16,16,0,0,0,32,56V80A16,16,0,0,0,48,96H208a16,16,0,0,0,16-16V56A16,16,0,0,0,208,40Zm0,40H48V56H208V80ZM160,216a8,8,0,0,1-8,8H136v16a8,8,0,0,1-16,0V224H104a8,8,0,0,1,0-16h16V192a8,8,0,0,1,16,0v16h16A8,8,0,0,1,160,216Z" />
    </g>
  ),
  addColumnRight: (
    <g fill="currentColor" stroke="none" transform="scale(0.09375)">
      <path d="M80,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H80a16,16,0,0,0,16-16V48A16,16,0,0,0,80,32Zm0,176H56V48H80ZM152,32H128a16,16,0,0,0-16,16V208a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16V48A16,16,0,0,0,152,32Zm0,176H128V48h24Zm96-80a8,8,0,0,1-8,8H224v16a8,8,0,0,1-16,0V136H192a8,8,0,0,1,0-16h16V104a8,8,0,0,1,16,0v16h16A8,8,0,0,1,248,128Z" />
    </g>
  ),
  removeTable: (
    <path
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M21 12V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7m9-12H3m6-6v18m8-4l4 4m0-4l-4 4"
    />
  ),
  removeRow: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        opacity={0.2}
        d="M21.24 6.37c0 1.3 0 1.95-.29 2.43a2 2 0 0 1-.67.67c-.48.29-1.13.29-2.43.29H6.48c-1.3 0-1.95 0-2.43-.29a2 2 0 0 1-.67-.67c-.3-.48-.3-1.13-.3-2.43s0-1.94.3-2.42a2 2 0 0 1 .67-.67c.48-.3 1.13-.3 2.43-.3h11.37c1.3 0 1.95 0 2.43.3q.41.25.67.67c.3.48.3 1.13.3 2.42"
      />
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.8 17.22H8.2" />
      <rect
        width="18.48"
        height="6.77"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        rx={2}
        transform="matrix(1 0 0 -1 2.76 9.76)"
      />
    </>
  ),
  removeColumn: (
    <>
      <path
        fill="currentColor"
        stroke="none"
        opacity={0.2}
        d="M6.37 2.76c1.3 0 1.95 0 2.43.29q.41.26.67.67c.29.48.29 1.13.29 2.43v11.37c0 1.3 0 1.95-.29 2.43a2 2 0 0 1-.67.67c-.48.3-1.13.3-2.43.3s-1.94 0-2.42-.3a2 2 0 0 1-.67-.67c-.3-.48-.3-1.13-.3-2.43V6.15c0-1.3 0-1.95.3-2.43a2 2 0 0 1 .67-.67c.48-.29 1.13-.29 2.42-.29"
      />
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.41 12h7.6" />
      <rect
        width="18.48"
        height="6.77"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        rx={2}
        transform="matrix(0 -1 -1 0 9.76 21.24)"
      />
    </>
  ),
  addColumnLeft: (
    <g fill="currentColor" stroke="none" transform="scale(0.09375)">
      <path d="M128,32H104A16,16,0,0,0,88,48V208a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16V48A16,16,0,0,0,128,32Zm0,176H104V48h24ZM200,32H176a16,16,0,0,0-16,16V208a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16V48A16,16,0,0,0,200,32Zm0,176H176V48h24ZM72,128a8,8,0,0,1-8,8H48v16a8,8,0,0,1-16,0V136H16a8,8,0,0,1,0-16H32V104a8,8,0,0,1,16,0v16H64A8,8,0,0,1,72,128Z" />
    </g>
  ),
  alignRight: <path d="M4 6h16M7 10h13M4 14h16M9 18h11" />,
  alignCenter: <path d="M4 6h16M6 10h12M4 14h16M7 18h10" />,
  alignLeft: <path d="M4 6h16M4 10h13M4 14h16M4 18h11" />,
  undo: (
    <>
      <path d="M9 5L4 10l5 5" />
      <path d="M4 10h9a6 6 0 0 1 6 6v3" />
    </>
  ),
  redo: (
    <>
      <path d="M15 5l5 5-5 5" />
      <path d="M20 10h-9a6 6 0 0 0-6 6v3" />
    </>
  ),
  emoji: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14a4.5 4.5 0 0 0 7 0" />
      <circle cx="9" cy="9.5" r="0.8" fill="currentColor" />
      <circle cx="15" cy="9.5" r="0.8" fill="currentColor" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M10 9.5l5 2.5-5 2.5z" />
    </>
  ),
  accordion: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 13h8M8 16.5h5M16 6.5l2 2 2-2" />
    </>
  ),
  textColor: (
    <path
      fill="currentColor"
      stroke="none"
      d="M5 18h14v3H5zm7.5-14h-1c-.401 0-.764.24-.921.609L5.745 16h2.173l1.273-3h5.604l1.268 3h2.171L13.421 4.61A1 1 0 0 0 12.5 4m-2.46 7l1.959-4.616L13.95 11z"
    />
  ),
  fontSize: (
    <path
      fill="currentColor"
      stroke="none"
      d="m22 6l-3-4l-3 4h2v4h-2l3 4l3-4h-2V6zM9.307 4l-6 16h2.137l1.875-5h6.363l1.875 5h2.137l-6-16zm-1.239 9L10.5 6.515L12.932 13z"
    />
  ),
  tableCaption: (
    <>
      <path d="M4 5h16" />
      <rect x="3" y="9" width="18" height="11" rx="2" />
      <path d="M3 13h18M9 9v11" />
    </>
  ),
  chevronDown: <path d="M6 9l6 6 6-6" />,
  eraser: (
    <>
      <path d="M19 20h-10.5l-4.21 -4.3a1 1 0 0 1 0 -1.41l10 -10a1 1 0 0 1 1.41 0l5 5a1 1 0 0 1 0 1.41l-9.2 9.3" />
      <path d="M18 13.3l-6.3 -6.3" />
    </>
  ),
  backgroundColor: (
    <g transform="scale(1.2)">
      <path
        fill="currentColor"
        stroke="none"
        d="M2 10.664V13.5A2.5 2.5 0 0 0 4.5 16h11a2.5 2.5 0 0 0 2.5-2.5v-7A2.5 2.5 0 0 0 15.5 4H9.478l.671.672q.157.156.285.328H15.5A1.5 1.5 0 0 1 17 6.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 13.5v-1.836zM5 1.5a.5.5 0 0 1 1 0v1.174c.48.022.954.217 1.32.583L9.443 5.38a2 2 0 0 1 0 2.828l-2.828 2.829a2 2 0 0 1-2.829 0L1.664 8.914a2 2 0 0 1 0-2.828l2.828-2.829c.153-.153.325-.276.508-.369zm0 4V4.164L2.664 6.5h6.32a1 1 0 0 0-.249-.414L6.614 3.964A1 1 0 0 0 6 3.676V5.5a.5.5 0 0 1-1 0m-2.922 2c0 .256.098.512.293.707l2.121 2.121a1 1 0 0 0 1.415 0L8.735 7.5zm8.084.926l.215-.259a.5.5 0 0 1 .746 0l.215.26c.124.157.29.38.458.64c.318.497.704 1.228.704 1.933c0 1.009-.673 2-1.75 2C9.672 13 9 12.009 9 11c0-.705.386-1.436.704-1.932c.167-.261.333-.484.458-.642m.588.881a7 7 0 0 0-.204.3C10.24 10.085 10 10.605 10 11c0 .293.1.566.248.749a.62.62 0 0 0 .502.251a.62.62 0 0 0 .502-.251A1.22 1.22 0 0 0 11.5 11c0-.396-.24-.915-.546-1.393a7 7 0 0 0-.204-.3"
      />
    </g>
  ),
  alignJustify: <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />,
  lineHeight: (
    <>
      <path d="M8 5h13M8 12h13M8 19h13" />
      <path d="M3 8V4M1.5 5.5L3 4l1.5 1.5M3 16v4M1.5 18.5L3 20l1.5-1.5" />
    </>
  ),
  // آیکون‌های MDI (viewBox 2048) با فیلد رنگی
  spaceBefore: (
    <g fill="currentColor" stroke="none" transform="scale(0.01171875)">
      <path d="M128 1792v-128h1792v128zm0-640h1792v128H128zm1149-451l-317 317l-317-317l90-90l163 163V128h128v646l163-163z" />
    </g>
  ),
  spaceAfter: (
    <g fill="currentColor" stroke="none" transform="scale(0.01171875)">
      <path d="M128 768V640h1792v128zm0-640h1792v128H128zm896 1414l163-163l90 90l-317 317l-317-317l90-90l163 163V896h128z" />
    </g>
  ),
  rowHeight: (
    <>
      <path d="M4 5h16M4 19h16" />
      <path d="M12 8v8M9.5 10.5L12 8l2.5 2.5M9.5 13.5L12 16l2.5-2.5" />
    </>
  ),
  // ترازبندی متن خانهٔ جدول (۳×۳ افقی × عمودی) — آیکون‌های MDI
  cellAlignTopLeft: (
    <svg viewBox="0 0 20 20" width="24" height="24">
      <path fill="currentColor" stroke="none" d="M5.5 3A2.5 2.5 0 0 0 3 5.5v9A2.5 2.5 0 0 0 5.5 17h9a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 14.5 3zM4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 14.5zm2.5.5a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1zm0 3a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1z" />
    </svg>
  ),
  cellAlignTopCenter: (
    <svg viewBox="0 0 16 16" width="24" height="24">
      <path fill="currentColor" stroke="none" d="M4.5 2A2.5 2.5 0 0 0 2 4.5v7A2.5 2.5 0 0 0 4.5 14h7a2.5 2.5 0 0 0 2.5-2.5v-7A2.5 2.5 0 0 0 11.5 2zM3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 11.5zm2.5.5a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1zm1 3a.5.5 0 0 0 0 1h3a.5.5 0 0 0 0-1z" />
    </svg>
  ),
  cellAlignTopRight: (
    <svg viewBox="0 0 20 20" width="24" height="24">
      <path fill="currentColor" stroke="none" d="M5.5 3A2.5 2.5 0 0 0 3 5.5v9A2.5 2.5 0 0 0 5.5 17h9a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 14.5 3zM4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 14.5zm9.5.5a.5.5 0 0 1 0 1h-7a.5.5 0 0 1 0-1zm0 3a.5.5 0 0 1 0 1h-5a.5.5 0 0 1 0-1z" />
    </svg>
  ),
  cellAlignMiddleLeft: (
    <svg viewBox="0 0 20 20" width="24" height="24">
      <path fill="currentColor" stroke="none" d="M5.5 3A2.5 2.5 0 0 0 3 5.5v9A2.5 2.5 0 0 0 5.5 17h9a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 14.5 3zM4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 14.5zM6.5 8a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1zm0 3a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1z" />
    </svg>
  ),
  cellAlignCenter: (
    <svg viewBox="0 0 20 20" width="24" height="24">
      <path fill="currentColor" stroke="none" d="M14.5 3A2.5 2.5 0 0 1 17 5.5v9a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 3 14.5v-9A2.5 2.5 0 0 1 5.5 3zm0 1h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16h9a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 14.5 4M6 8.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5m1 3a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5" />
    </svg>
  ),
  cellAlignMiddleRight: (
    <svg viewBox="0 0 24 24" width="24" height="24">
      <path fill="currentColor" stroke="none" d="M5.75 3A2.75 2.75 0 0 0 3 5.75v12.5A2.75 2.75 0 0 0 5.75 21h12.5A2.75 2.75 0 0 0 21 18.25V5.75A2.75 2.75 0 0 0 18.25 3zM4.5 5.75c0-.69.56-1.25 1.25-1.25h12.5c.69 0 1.25.56 1.25 1.25v12.5c0 .69-.56 1.25-1.25 1.25H5.75c-.69 0-1.25-.56-1.25-1.25zM16.75 9a.75.75 0 0 1 0 1.5h-9.5a.75.75 0 0 1 0-1.5zm0 4a.75.75 0 0 1 0 1.5h-6.5a.75.75 0 0 1 0-1.5z" />
    </svg>
  ),
  cellAlignBottomLeft: (
    <svg viewBox="0 0 20 20" width="24" height="24">
      <path fill="currentColor" stroke="none" d="M5.5 3A2.5 2.5 0 0 0 3 5.5v9A2.5 2.5 0 0 0 5.5 17h9a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 14.5 3zM4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 14.5zM6.5 10a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1zm0 3a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1z" />
    </svg>
  ),
  cellAlignBottomCenter: (
    <svg viewBox="0 0 20 20" width="24" height="24">
      <path fill="currentColor" stroke="none" d="M5.5 3A2.5 2.5 0 0 0 3 5.5v9A2.5 2.5 0 0 0 5.5 17h9a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 14.5 3zM4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 14.5zM6.5 10a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1zm1 3a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1z" />
    </svg>
  ),
  cellAlignBottomRight: (
    <svg viewBox="0 0 24 24" width="24" height="24">
      <path fill="currentColor" stroke="none" d="M5.75 3A2.75 2.75 0 0 0 3 5.75v12.5A2.75 2.75 0 0 0 5.75 21h12.5A2.75 2.75 0 0 0 21 18.25V5.75A2.75 2.75 0 0 0 18.25 3zM4.5 5.75c0-.69.56-1.25 1.25-1.25h12.5c.69 0 1.25.56 1.25 1.25v12.5c0 .69-.56 1.25-1.25 1.25H5.75c-.69 0-1.25-.56-1.25-1.25zm12.25 5.75a.75.75 0 0 1 0 1.5h-9.5a.75.75 0 0 1 0-1.5zm0 4a.75.75 0 0 1 0 1.5h-6.5a.75.75 0 0 1 0-1.5z" />
    </svg>
  ),
  borderRadius: (
    <path
      fill="currentColor"
      stroke="none"
      d="M3 16c0 2.8 2.2 5 5 5h2v-2H8c-1.7 0-3-1.3-3-3v-2H3zm18-8c0-2.8-2.2-5-5-5h-2v2h2c1.7 0 3 1.3 3 3v2h2zm-5 13c2.8 0 5-2.2 5-5v-2h-2v2c0 1.7-1.3 3-3 3h-2v2zM8 3C5.2 3 3 5.2 3 8v2h2V8c0-1.7 1.3-3 3-3h2V3z"
    />
  ),
  border: (
    <g fill="none">
      <path
        fill="currentColor"
        stroke="none"
        opacity=".2"
        d="M13.24 2.76c3.77 0 5.66 0 6.83 1.17s1.17 3.06 1.17 6.83v2.48c0 3.77 0 5.66-1.17 6.83s-3.06 1.17-6.83 1.17h-2.48c-3.77 0-5.66 0-6.83-1.17S2.76 17 2.76 13.24v-2.48c0-3.77 0-5.66 1.17-6.83S7 2.76 10.76 2.76z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M10.76 21.24h2.48c3.77 0 5.66 0 6.83-1.17s1.17-3.06 1.17-6.83V9.07c0-2.16 0-3.23-.4-4.06a4 4 0 0 0-1.85-1.85c-.83-.4-1.9-.4-4.06-.4h-4.17c-3.77 0-5.66 0-6.83 1.17S2.76 7 2.76 10.76v2.48c0 3.77 0 5.66 1.17 6.83s3.06 1.17 6.83 1.17M12 15.36V8.63m0-3.87v-2m0 18.48v-2m-7.24-7.12h-2m18.48 0h-2M15.37 12H8.63"
      />
    </g>
  ),
  borderTop: (
    <g fill="none">
      <path
        fill="currentColor"
        stroke="none"
        opacity=".2"
        d="M15.24 2.76c2.83 0 4.24 0 5.12.88s.88 2.3.88 5.12v6.48c0 2.83 0 4.25-.88 5.12s-2.3.88-5.12.88H8.76c-2.83 0-4.24 0-5.12-.88c-.88-.87-.88-2.29-.88-5.12V8.76c0-2.83 0-4.24.88-5.12s2.3-.88 5.12-.88z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M15.37 12H8.63M12 8.63v6.73M2.76 5.3a2.57 2.57 0 0 1 2.56-2.56h13.35a2.57 2.57 0 0 1 2.57 2.56M2.7 18.6v.05a2.6 2.6 0 0 0 2.62 2.61m15.98-2.53v.06a2.5 2.5 0 0 1-2.48 2.47m-7.98-.06h2.26m8.1-8.11v-2.25m-18.48.07v2.25"
      />
    </g>
  ),
  borderVertical: (
    <g fill="none">
      <path
        fill="currentColor"
        stroke="none"
        opacity=".2"
        d="M21.24 15.27c0 2.83 0 4.25-.88 5.13s-2.3.87-5.12.87H8.76c-2.83 0-4.24 0-5.12-.87c-.88-.88-.88-2.3-.88-5.13V8.8c0-2.82 0-4.24.88-5.12s2.3-.88 5.12-.88h6.48c2.83 0 4.24 0 5.12.88s.88 2.3.88 5.12z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M12 15.4V8.67m3.37 3.36H8.63M18.68 2.8a2.57 2.57 0 0 1 2.56 2.56V18.7a2.56 2.56 0 0 1-2.56 2.56m-7.97-.03h2.6m-2.6-18.48h2.6M5.34 21.2a2.56 2.56 0 0 1-2.57-2.56V5.3a2.57 2.57 0 0 1 2.57-2.56"
      />
    </g>
  ),
  borderBottom: (
    <g fill="none">
      <path
        fill="currentColor"
        stroke="none"
        opacity=".2"
        d="M15.24 21.24c2.83 0 4.24 0 5.12-.88s.88-2.3.88-5.12V8.76c0-2.83 0-4.25-.88-5.12s-2.3-.88-5.12-.88H8.76c-2.83 0-4.24 0-5.12.88c-.88.87-.88 2.29-.88 5.12v6.48c0 2.83 0 4.24.88 5.12s2.3.88 5.12.88z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M15.37 12H8.63M12 15.37V8.64M2.76 18.7a2.57 2.57 0 0 0 2.56 2.56h13.35a2.57 2.57 0 0 0 2.57-2.56M2.7 5.4v-.05a2.6 2.6 0 0 1 2.62-2.61M21.3 5.27V5.2a2.5 2.5 0 0 0-2.48-2.47m-7.98.07h2.26m8.1 8.11v2.25m-18.48-.07v-2.25"
      />
    </g>
  ),
  borderLeft: (
    <g fill="none">
      <path
        fill="currentColor"
        stroke="none"
        opacity=".2"
        d="M2.76 15.24c0 2.83 0 4.24.88 5.12s2.3.88 5.12.88h6.48c2.83 0 4.25 0 5.12-.88s.88-2.3.88-5.12V8.76c0-2.83 0-4.24-.87-5.12c-.88-.88-2.3-.88-5.13-.88H8.76c-2.83 0-4.24 0-5.12.88s-.88 2.3-.88 5.12z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M12 15.36V8.63M8.63 12h6.74M5.3 2.76a2.57 2.57 0 0 0-2.56 2.56v13.35a2.57 2.57 0 0 0 2.56 2.57M18.6 2.7h.05a2.6 2.6 0 0 1 2.61 2.62M18.73 21.3h.06a2.47 2.47 0 0 0 2.47-2.48m-.06-7.98v2.26m-8.11 8.1h-2.25m.08-18.48h2.24"
      />
    </g>
  ),
  borderNone: (
    <g fill="none">
      <path
        fill="currentColor"
        stroke="none"
        opacity=".2"
        d="M21.24 15.28c0 2.82 0 4.24-.88 5.12s-2.3.88-5.12.88H8.76c-2.83 0-4.24 0-5.12-.88s-.88-2.3-.88-5.12V8.79c0-2.82 0-4.24.88-5.12s2.3-.88 5.12-.88h6.48c2.83 0 4.24 0 5.12.88s.88 2.3.88 5.12z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M12 15.37V8.63M15.37 12H8.63M5.39 2.74h-.06a2.6 2.6 0 0 0-2.61 2.61m15.89-2.61h.06a2.6 2.6 0 0 1 2.61 2.61M5.25 21.33h-.06a2.47 2.47 0 0 1-2.47-2.47m16.03 2.47h.06c1.37 0 2.47-1.1 2.47-2.47m-18.5-7.98v2.25m18.46-2.25v2.25m-10.34 8.1h2.24M10.9 2.75h2.24"
      />
    </g>
  ),
  borderRight: (
    <g fill="none">
      <path
        fill="currentColor"
        stroke="none"
        opacity=".2"
        d="M21.24 15.24c0 2.83 0 4.24-.88 5.12s-2.3.88-5.12.88H8.76c-2.83 0-4.25 0-5.12-.88s-.88-2.3-.88-5.12V8.76c0-2.83 0-4.24.88-5.12c.87-.88 2.29-.88 5.12-.88h6.48c2.83 0 4.24 0 5.12.88s.88 2.3.88 5.12z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M12 15.36V8.63M15.37 12H8.64M18.7 2.76a2.57 2.57 0 0 1 2.56 2.56v13.35a2.57 2.57 0 0 1-2.56 2.57M5.4 2.7h-.05a2.6 2.6 0 0 0-2.61 2.62M5.27 21.3H5.2a2.47 2.47 0 0 1-2.47-2.48m.07-7.98v2.26m8.12 8.1h2.24m-.07-18.48h-2.25"
      />
    </g>
  ),
  borderHorizontal: (
    <g fill="none">
      <path
        fill="currentColor"
        stroke="none"
        opacity=".2"
        d="M8.73 21.24c-2.83 0-4.25 0-5.13-.88s-.87-2.3-.87-5.12V8.76c0-2.83 0-4.24.87-5.12c.88-.88 2.3-.88 5.13-.88h6.48c2.82 0 4.24 0 5.12.88s.88 2.3.88 5.12v6.48c0 2.83 0 4.24-.88 5.12s-2.3.88-5.12.88z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M8.6 12h6.73m-3.36 3.37V8.63m9.23 10.05a2.57 2.57 0 0 1-2.56 2.56H5.3a2.57 2.57 0 0 1-2.56-2.56m.03-7.96v2.58m18.48-2.58v2.58M2.8 5.34a2.57 2.57 0 0 1 2.56-2.57H18.7a2.57 2.57 0 0 1 2.56 2.57"
      />
    </g>
  ),
  borderAll: (
    <path
      fill="currentColor"
      stroke="none"
      d="M3 5.75A2.75 2.75 0 0 1 5.75 3h12.5A2.75 2.75 0 0 1 21 5.75v12.5A2.75 2.75 0 0 1 18.25 21H5.75A2.75 2.75 0 0 1 3 18.25zm9.75 13.75h5.5c.69 0 1.25-.56 1.25-1.25v-5.5h-6.75zm-1.5-6.75H4.5v5.5c0 .69.56 1.25 1.25 1.25h5.5zm1.5-1.5h6.75v-5.5c0-.69-.56-1.25-1.25-1.25h-5.5zm-1.5-6.75h-5.5c-.69 0-1.25.56-1.25 1.25v5.5h6.75z"
    />
  ),
  borderInside: (
    <path
      fill="currentColor"
      stroke="none"
      d="M13.25 4.5a.75.75 0 0 0 0-1.5h-2.5a.75.75 0 0 0 0 1.5zM3.75 10a.75.75 0 0 1 .75.75v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 .75-.75m16.5 0a.75.75 0 0 0-.75.75v2.5a.75.75 0 0 0 1.5 0v-2.5a.75.75 0 0 0-.75-.75M14 20.25a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h2.5a.75.75 0 0 1 .75.75M6.25 3a.75.75 0 0 1 0 1.5h-.5c-.69 0-1.25.56-1.25 1.25v.5a.75.75 0 0 1-1.5 0v-.5A2.75 2.75 0 0 1 5.75 3zM17 3.75a.75.75 0 0 1 .75-.75h.5A2.75 2.75 0 0 1 21 5.75v.5a.75.75 0 0 1-1.5 0v-.5c0-.69-.56-1.25-1.25-1.25h-.5a.75.75 0 0 1-.75-.75M6.25 21a.75.75 0 0 0 0-1.5h-.5c-.69 0-1.25-.56-1.25-1.25v-.5a.75.75 0 0 0-1.5 0v.5A2.75 2.75 0 0 0 5.75 21zM17 20.25c0 .414.336.75.75.75h.5A2.75 2.75 0 0 0 21 18.25v-.5a.75.75 0 0 0-1.5 0v.5c0 .69-.56 1.25-1.25 1.25h-.5a.75.75 0 0 0-.75.75m-4.25-14a.75.75 0 0 0-1.5 0v5h-5a.75.75 0 0 0 0 1.5h5v5a.75.75 0 0 0 1.5 0v-5h5a.75.75 0 0 0 0-1.5h-5z"
    />
  ),
} satisfies Record<string, ReactNode>;

export type EditorIconName = keyof typeof ICONS;

export function EditorIcon({
  name,
  className,
}: {
  name: EditorIconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className ?? "h-5 w-5"}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {ICONS[name]}
    </svg>
  );
}
