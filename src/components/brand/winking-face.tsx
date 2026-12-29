import { CREAM, INK, ORANGE, PINK } from "./colors";
import { FACE, KNOT } from "./face";
import { blob, line } from "./shapes";

export const WINKING_FACE = [
  ...FACE.map((shape) => <path key={shape.d} {...shape} />),
  <circle key="knot" {...KNOT} />,
  <circle key="left-dot" cx="404" cy="441" r="13" fill={CREAM} />,
  <circle key="middle-dot" cx="512" cy="427" r="17" fill={CREAM} />,
  <circle key="right-dot" cx="620" cy="441" r="13" fill={CREAM} />,
  <circle key="eye" cx="402" cy="578" r="50" fill={INK} />,
  <circle key="glint" cx="421" cy="559" r="18" fill="#FFFFFF" />,
  <circle key="spark" cx="388" cy="600" r="8" fill="#FFFFFF" />,
  <path key="wink" {...line("M574 592Q626 538 678 592", INK, 30)} />,
  <ellipse key="left-cheek" cx="342" cy="662" rx="46" ry="28" fill={PINK} />,
  <ellipse key="right-cheek" cx="682" cy="662" rx="46" ry="28" fill={PINK} />,
  <path key="nose" {...blob("M494 626H530L512 646Z", INK, 20)} />,
  <path key="mouth" {...blob("M462 670Q512 690 562 670Q550 744 512 744Q474 744 462 670Z", INK, 16)} />,
  <path key="tongue" d="M486 724Q512 700 538 724Q526 742 512 742Q498 742 486 724Z" fill={ORANGE} />,
];
